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
const TOP = 40;
const CELL = 120;

type SlotsScene = Scene & { spinAt: number | null; instant: boolean; done: boolean };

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
  const steps = useSteps({
    total: 1,
    interactive,
    pace,
    autoGap: () => 700,
    settle: plan.settle,
    onStart,
    onDone,
  });
  const host = useRef<HTMLDivElement>(null);
  const spinAt = useRef<number | null>(null);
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
      const reelW = (W - 80) / n;
      // Reel background first, then the reels, then the cabinet on top with a window cut out of it.
      // Covering the overflow with the cabinet is much cheaper than clipping each reel.
      app.stage.addChild(new PIXI.Graphics().rect(40, TOP, W - 80, CELL * 3).fill(skin.look.reel!));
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
        app.stage.addChild(box);
        if (i > 0)
          app.stage.addChild(
            new PIXI.Graphics().rect(40 + i * reelW - 2, TOP, 4, CELL * 3).fill(skin.look.divider!),
          );
        return {
          box,
          icons,
          travel: (plan.strips[i]!.length + 3) * CELL,
          stopped: false,
          base: icons[PAYLINE]!.scale.x,
        };
      });
      // The cabinet is three nested rings, each cut out where the next begins, so no pixel is painted
      // more than once. (Stacking three filled panels would triple the fill work on a weak GPU.)
      app.stage.addChild(
        new PIXI.Graphics()
          .roundRect(0, 0, W, H, 36)
          .fill(p.highlight)
          .roundRect(6, 6, W - 12, H - 12, 32)
          .cut(),
        new PIXI.Graphics()
          .roundRect(6, 6, W - 12, H - 12, 32)
          .fill(p.surface)
          .roundRect(30, TOP - 10, W - 60, CELL * 3 + 20, 22)
          .cut(),
        new PIXI.Graphics()
          .roundRect(30, TOP - 10, W - 60, CELL * 3 + 20, 22)
          .fill(trim)
          .roundRect(40, TOP, W - 80, CELL * 3, 14)
          .cut(),
      );
      // Payline markers and the win bar.
      const y = TOP + CELL * 1.5;
      const marks = new PIXI.Graphics()
        .poly([22, y - 16, 44, y, 22, y + 16])
        .fill(p.highlight)
        .poly([W - 22, y - 16, W - 44, y, W - 22, y + 16])
        .fill(p.highlight);
      const bar = new PIXI.Graphics()
        .roundRect(40, y - CELL / 2 + 4, W - 80, CELL - 8, 12)
        .stroke({ width: 8, color: p.gold });
      bar.alpha = 0;
      app.stage.addChild(marks, bar);
      const isWin = readSlots(plan).kind === 'win';
      const s: SlotsScene = {
        spinAt: null,
        instant: false,
        done: false,
        frame(now) {
          reels.forEach((reel, i) => {
            const t = s.spinAt === null ? 0 : s.instant ? 1 : clamp01((now - s.spinAt) / plan.stops[i]!);
            // Ease to the stop without overshooting (an overshoot would drag another row across the
            // payline), then a small upward settle that only ever shows the reel's own next symbol.
            const since = s.spinAt === null || s.instant ? 999 : now - s.spinAt - plan.stops[i]!;
            const settle = since > 0 && since < 200 ? 10 * Math.sin((Math.PI * since) / 200) : 0;
            reel.box.y = TOP - (1 - easeOutCubic(t)) * reel.travel - settle;
            for (let k = 0; k < reel.icons.length; k++) {
              const yy = reel.box.y + k * CELL;
              reel.icons[k]!.visible = yy > TOP - CELL && yy < TOP + CELL * 3;
            }
            if (t >= 1 && !reel.stopped && s.spinAt !== null) {
              reel.stopped = true;
              if (!s.instant) sfxRef.current('pop');
            }
            const pulse = s.done && isWin && !s.instant ? 1 + 0.08 * Math.sin(now / 110 + i) : 1;
            reel.icons[PAYLINE]!.scale.set(reel.base * pulse);
          });
          bar.alpha = s.done && isWin ? (s.instant ? 1 : 0.65 + 0.35 * Math.sin(now / 160)) : 0;
        },
      };
      return s;
    },
    [plan, skin, theme],
  );

  // Hand the scene the wall-clock moment the spin began. If Pixi arrives late it catches up.
  useEffect(() => {
    if (steps.step >= 1 && spinAt.current === null) {
      spinAt.current = performance.now();
      if (pace === 'normal') sfx('spin');
    }
    const s = scene.current;
    if (!s) return;
    s.spinAt = spinAt.current;
    s.instant = pace !== 'normal';
    s.done = steps.done;
  }, [steps.step, steps.done, pace, status, built, scene, sfx]);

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
      </div>
      <div className="iw-pixi-actions">
        <button
          type="button"
          className="iw-btn iw-btn-xl"
          disabled={!interactive || steps.step >= 1}
          onClick={() => steps.advance() && sfx('tap')}
          data-iw-action="spin"
        >
          SPIN
        </button>
      </div>
      {steps.done && <span className="iw-sr">The reels show: {line}</span>}
    </div>
  );
}
