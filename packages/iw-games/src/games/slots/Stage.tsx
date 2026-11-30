import { useEffect, useRef } from 'react';
import { symbolUrl } from '../../kit/config';
import type { StageProps } from '../../kit/game';
import { cellSymbol } from '../../kit/game';
import { clamp01, easeOutCubic, pixiCss, usePixiScene } from '../../kit/pixi';
import type { Scene } from '../../kit/pixi';
import { useSteps } from '../../kit/steps';
import { symbolArt } from '../../art/symbols';
import { PAYLINE, readSlots } from './plan';
import type { SlotsPlan } from './plan';

const W = 600;
const H = 440;
/** The cabinet's width. The strip to its right holds the lever. */
const CW = 540;
const TOP = 40;
const CELL = 120;
/** Reel speed at full spin, in logical pixels per millisecond. */
const SPEED = 2.6;
const SPIN_UP = 260;
/** A stopping reel covers this far while it slows; the time follows from the speed so nothing jerks. */
const STOP_DIST = CELL * 5;
const STOP_MS = (3 * STOP_DIST) / SPEED;
const SETTLE = STOP_MS + 700;

type SlotsScene = Scene & {
  spinAt: number | null;
  /** When each reel was told to stop. */
  stopAt: (number | null)[];
  instant: boolean;
  done: boolean;
};

export function SlotsStage({
  plan,
  tiers,
  config,
  skin,
  theme,
  interactive,
  pace,
  sfx,
  onStart,
  onDone,
}: StageProps<SlotsPlan>) {
  // One step starts the spin, then one step per reel stops it, left to right. Pressing STOP only
  // brings the next stop forward: where each reel stops was fixed by the plan before the spin.
  const total = 1 + plan.reels;
  const steps = useSteps({
    total,
    interactive,
    pace,
    autoGap: (i) => (i === 0 ? 700 : i === 1 ? 1100 : 560),
    settle: SETTLE,
    onStart,
    onDone,
  });
  const host = useRef<HTMLDivElement>(null);
  const spinAt = useRef<number | null>(null);
  const stopAt = useRef<(number | null)[]>(plan.window.map(() => null));
  const sfxRef = useRef(sfx);
  sfxRef.current = sfx;

  const { scene, status, built } = usePixiScene<SlotsScene>(
    host,
    W,
    H,
    (PIXI, app) => {
      const p = theme.pixi;
      const trim = p[(skin.look.trim as 'gold' | 'glow' | 'highlight') ?? 'gold'];
      const n = plan.reels;
      const reelW = (CW - 80) / n;
      const cabinet = new PIXI.Container();
      app.stage.addChild(cabinet);
      // Reel background first, then the reels, then the cabinet on top with a window cut out of it.
      // Covering the overflow with the cabinet is much cheaper than clipping each reel.
      cabinet.addChild(new PIXI.Graphics().rect(40, TOP, CW - 80, CELL * 3).fill(skin.look.reel!));
      const reels = plan.window.map((window, i) => {
        const cells = [...window, ...plan.strips[i]!, ...plan.start[i]!];
        const box = new PIXI.Container();
        box.x = 40 + i * reelW;
        const icons = cells.map((cell, k) => {
          const id = cellSymbol(cell, tiers, skin, config);
          const custom = 'tier' in cell ? config.tierSymbols[cell.tier]?.imageUrl : undefined;
          const g = app.sprite(custom ?? symbolUrl(config, id), Math.min(reelW, CELL) * 0.84, id);
          g.position.set(reelW / 2, k * CELL + CELL / 2);
          box.addChild(g);
          return g;
        });
        cabinet.addChild(box);
        if (i > 0)
          cabinet.addChild(
            new PIXI.Graphics().rect(40 + i * reelW - 2, TOP, 4, CELL * 3).fill(skin.look.divider!),
          );
        return { box, icons, travel: (plan.strips[i]!.length + 3) * CELL, stopped: false };
      });
      // The cabinet is three nested rings, each cut out where the next begins, so no pixel is painted
      // more than once. (Stacking three filled panels would triple the fill work on a weak GPU.)
      cabinet.addChild(
        new PIXI.Graphics()
          .roundRect(0, 0, CW, H, 36)
          .fill(p.highlight)
          .roundRect(6, 6, CW - 12, H - 12, 32)
          .cut(),
        new PIXI.Graphics()
          .roundRect(6, 6, CW - 12, H - 12, 32)
          .fill(p.surface)
          .roundRect(30, TOP - 10, CW - 60, CELL * 3 + 20, 22)
          .cut(),
        new PIXI.Graphics()
          .roundRect(30, TOP - 10, CW - 60, CELL * 3 + 20, 22)
          .fill(trim)
          .roundRect(40, TOP, CW - 80, CELL * 3, 14)
          .cut(),
      );
      // Two sets of bulbs along the top and bottom of the cabinet, lit in turn.
      const bulbs = [0, 1].map((set) => {
        const g = new PIXI.Graphics();
        for (let k = set; k < 12; k += 2)
          for (const yy of [18, H - 20]) g.circle(64 + k * ((CW - 128) / 11), yy, 6).fill(0xffffff);
        cabinet.addChild(g);
        return g;
      });
      // Payline markers and the win bar.
      const y = TOP + CELL * 1.5;
      const marks = new PIXI.Graphics()
        .poly([22, y - 16, 44, y, 22, y + 16])
        .fill(p.highlight)
        .poly([CW - 22, y - 16, CW - 44, y, CW - 22, y + 16])
        .fill(p.highlight);
      const bar = new PIXI.Graphics()
        .roundRect(40, y - CELL / 2 + 4, CW - 80, CELL - 8, 12)
        .stroke({ width: 8, color: p.gold });
      bar.alpha = 0;
      cabinet.addChild(marks, bar);
      // Sparks thrown from the payline on a win.
      const sparks = Array.from({ length: 18 }, (_, k) => {
        const g = new PIXI.Graphics().poly([0, -9, 5, 0, 0, 9, -5, 0]).fill(k % 3 ? p.gold : 0xffffff);
        g.visible = false;
        cabinet.addChild(g);
        const a = -Math.PI / 2 + ((k % 9) - 4) * 0.3;
        return {
          g,
          x: 60 + (k / 17) * (CW - 120),
          vx: Math.cos(a) * 0.5,
          vy: Math.sin(a) * (0.5 + (k % 4) * 0.12),
        };
      });
      // The lever: a slot, an arm and a ball that the player can pull.
      const PIVOT = 300;
      const arm = new PIXI.Graphics().rect(-5, 0, 10, 1).fill(p.muted);
      const knob = new PIXI.Graphics()
        .circle(0, 0, 24)
        .fill(p.highlight)
        .circle(-7, -8, 7)
        .fill({ color: 0xffffff, alpha: 0.6 });
      app.stage.addChild(
        new PIXI.Graphics()
          .roundRect(CW - 6, PIVOT - 26, 40, 52, 12)
          .fill(p.surface2)
          .stroke({ width: 3, color: p.highlight }),
        arm,
        knob,
      );
      const isWin = readSlots(plan).kind === 'win';
      let doneAt = 0;
      let thump = -1e9;
      const s: SlotsScene = {
        spinAt: null,
        stopAt: reels.map(() => null),
        instant: false,
        done: false,
        frame(now) {
          const spinning = s.spinAt !== null && !s.instant;
          reels.forEach((reel, i) => {
            const stop = s.stopAt[i] ?? null;
            let u = reel.travel; // distance still to roll before the final position
            let fast = false;
            let settle = 0;
            if (s.spinAt !== null && s.instant) u = 0;
            else if (s.spinAt !== null && stop !== null) {
              const since = now - stop;
              u = STOP_DIST * (1 - easeOutCubic(clamp01(since / STOP_MS)));
              fast = since < STOP_MS * 0.3;
              // Ease to the stop without overshooting (an overshoot would drag another row across the
              // payline), then a small settle that only ever shows the reel's own next symbol.
              const after = since - STOP_MS;
              settle = after > 0 && after < 200 ? 10 * Math.sin((Math.PI * after) / 200) : 0;
              if (since >= STOP_MS && !reel.stopped) {
                reel.stopped = true;
                thump = now;
                sfxRef.current('pop');
              }
            } else if (s.spinAt !== null) {
              // Each reel starts a moment after the one before, gets up to speed, then loops its strip.
              const d = now - s.spinAt - i * 90;
              if (d > 0) {
                const rolled = d < SPIN_UP ? (SPEED * d * d) / (2 * SPIN_UP) : SPEED * (d - SPIN_UP / 2);
                const loop = reel.travel - STOP_DIST;
                u = STOP_DIST + ((((reel.travel - rolled - STOP_DIST) % loop) + loop) % loop);
                fast = d > SPIN_UP * 0.6;
              }
            }
            reel.box.y = TOP - u - settle;
            for (let k = 0; k < reel.icons.length; k++) {
              const icon = reel.icons[k]!;
              const yy = reel.box.y + k * CELL;
              icon.visible = yy > TOP - CELL && yy < TOP + CELL * 3;
              // Symbols stretch a little at speed, which reads as motion blur. (Fading them as well cost
              // several frames a second on a slow phone.) Only the few
              // on screen are touched, and only when that changes.
              const stretch = fast ? 1.22 : 1;
              if (icon.visible && icon.scale.y !== stretch) icon.scale.set(1, stretch);
            }
            if (s.done && isWin && !s.instant)
              reel.icons[PAYLINE]!.scale.set(1 + 0.09 * Math.sin(now / 110 + i));
          });
          // A reel landing gives the whole cabinet a small knock.
          const k = now - thump;
          cabinet.y = k < 160 ? 5 * Math.sin((Math.PI * k) / 80) * (1 - k / 160) : 0;
          // Lights: a slow blink at rest, a fast chase while spinning, all on and gold for a win.
          const won = s.done && isWin;
          const phase = Math.floor(now / (spinning && !s.done ? 110 : 520)) % 2;
          bulbs.forEach((g, set) => {
            g.tint = won ? p.gold : 0xffffff;
            g.alpha = won
              ? s.instant
                ? 1
                : 0.6 + 0.4 * Math.sin(now / 90 + set * 3)
              : set === phase
                ? 1
                : 0.25;
          });
          bar.alpha = won ? (s.instant ? 1 : 0.65 + 0.35 * Math.sin(now / 160)) : 0;
          if (won && !doneAt) doneAt = now;
          const since = now - doneAt;
          for (const sp of sparks) {
            sp.g.visible = won && !s.instant && since < 900;
            if (!sp.g.visible) continue;
            sp.g.position.set(sp.x + sp.vx * since, y + sp.vy * since + 0.0009 * since * since);
            sp.g.rotation = since / 120;
            sp.g.alpha = 1 - since / 900;
          }
          // The lever dips when the spin starts and springs back.
          const pulled = s.spinAt === null || s.instant ? 1e9 : now - s.spinAt;
          const dip = pulled < 150 ? pulled / 150 : pulled < 700 ? 1 - easeOutCubic((pulled - 150) / 550) : 0;
          knob.position.set(CW + 32, PIVOT - 190 + dip * 170);
          arm.position.set(CW + 22, knob.y);
          arm.scale.y = PIVOT - knob.y;
        },
      };
      return s;
    },
    [plan, skin, theme],
  );

  // Hand the scene the wall-clock moments the spin began and each reel was stopped. If Pixi arrives
  // late it catches up.
  useEffect(() => {
    if (steps.step >= 1 && spinAt.current === null) {
      spinAt.current = performance.now();
      if (pace === 'normal') sfx('spin');
    }
    for (let i = 0; i < steps.step - 1; i++) stopAt.current[i] ??= performance.now();
    const s = scene.current;
    if (!s) return;
    s.spinAt = spinAt.current;
    s.stopAt = stopAt.current;
    s.instant = pace !== 'normal';
    s.done = steps.done;
  }, [steps.step, steps.done, pace, status, built, scene, sfx]);

  // Once spinning, the reels stop by themselves in turn. STOP (or a tap on the reels) only brings the
  // next one forward.
  const { step, auto, advance } = steps;
  useEffect(() => {
    if (auto || step < 1 || step >= total) return;
    const t = setTimeout(() => advance(), pace !== 'normal' ? 60 : step === 1 ? 1300 : 620);
    return () => clearTimeout(t);
  }, [auto, step, total, pace, advance]);

  const press = () => steps.advance() && sfx('tap');
  const pullFrom = useRef<number | null>(null);
  const spinning = step >= 1 && step < total;

  const line = plan.window
    .map((reel) => symbolArt(cellSymbol(reel[PAYLINE]!, tiers, skin, config)).label)
    .join(', ');
  return (
    <div className="iw-pixi" data-iw-slots data-pixi={status}>
      <style href="iw-pixi" precedence="iw">
        {pixiCss}
      </style>
      <div ref={host} className="iw-pixi-canvas" style={{ aspectRatio: `${W} / ${H}` }}>
        {status === 'failed' && (
          <div className="iw-pixi-fallback">{steps.done ? `The reels show: ${line}` : 'Reels ready'}</div>
        )}
        {/* Extra ways to do what the button does: tap the reels to stop the next one, pull the lever to
            spin. The button below is the one keyboards and screen readers use. */}
        <button
          type="button"
          className="iw-pixi-tap"
          style={{
            inset: '9% 10% 9% 6%',
            width: 'auto',
            height: 'auto',
            cursor: spinning ? 'pointer' : 'default',
          }}
          disabled={!interactive || !spinning}
          onClick={press}
          tabIndex={-1}
          aria-hidden="true"
        />
        <button
          type="button"
          className="iw-pixi-tap"
          style={{ inset: '12% 0 22% auto', width: 'max(10%, 44px)', height: 'auto', touchAction: 'none' }}
          disabled={!interactive || step >= 1}
          onClick={press}
          onPointerDown={(e) => (pullFrom.current = e.clientY)}
          onPointerMove={(e) => {
            if (pullFrom.current !== null && e.clientY - pullFrom.current > 14) {
              pullFrom.current = null;
              press();
            }
          }}
          onPointerUp={() => (pullFrom.current = null)}
          tabIndex={-1}
          aria-hidden="true"
          data-iw-lever
        />
      </div>
      <div className="iw-pixi-actions">
        <button
          type="button"
          className="iw-btn iw-btn-xl"
          disabled={!interactive || step >= total}
          onClick={press}
          data-iw-action="spin"
        >
          {step === 0 ? 'SPIN' : 'STOP'}
        </button>
      </div>
      {steps.done && <span className="iw-sr">The reels show: {line}</span>}
    </div>
  );
}
