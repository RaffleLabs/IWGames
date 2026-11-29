import { useEffect, useRef } from 'react';
import { asset, symbolUrl } from '../../kit/config';
import type { StageProps } from '../../kit/game';
import { tierSymbolMap } from '../../kit/game';
import { clamp01, easeOutBack, pixiCss, usePixiScene } from '../../kit/pixi';
import type { Scene } from '../../kit/pixi';
import { createRng } from '../../kit/rng';
import { useSteps } from '../../kit/steps';
import type { PinataPlan } from './plan';

/** What showers out of every piñata. They are decoys in every skin, so they are never a prize symbol. */
export const DEBRIS_SYMBOLS = ['sweet', 'sweet-yellow'] as const;

const W = 600;
const H = 600;
const CX = 300;
const CY = 300;
const SIZE = 400;
const hex = (c: string | undefined) => parseInt((c ?? '#ffffff').slice(1), 16);

type PinataScene = Scene & { hitTimes: number[]; instant: boolean };

export function PinataStage({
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
}: StageProps<PinataPlan>) {
  const steps = useSteps({
    total: plan.hits,
    interactive,
    pace,
    autoGap: (i) => plan.gaps[i] ?? 700,
    settle: plan.settle,
    onStart,
    onDone,
  });
  const host = useRef<HTMLDivElement>(null);
  const hitTimes = useRef<number[]>([]);

  const { scene, status, built } = usePixiScene<PinataScene>(
    host,
    W,
    H,
    (PIXI, app) => {
      const p = theme.pixi;
      const rng = createRng(plan.seed);
      const colors = [hex(skin.look.c1), hex(skin.look.c2), hex(skin.look.c3), hex(skin.look.c4)];
      const art = (name: string) => asset(config, `characters/${skin.look.art}${name}.webp`);

      // The rope hangs inside the swinging container, so it swings with the piñata and is never redrawn.
      const rope = new PIXI.Graphics()
        .moveTo(0, 0)
        .lineTo(0, CY - SIZE / 2 + 16)
        .stroke({ width: 6, color: p.muted });
      const swing = new PIXI.Container();
      swing.position.set(CX, 0);
      const body = new PIXI.Container();
      body.position.set(0, CY);
      const whole = app.sprite(art(''), SIZE);
      const cracked = app.sprite(art('-cracked'), SIZE);
      cracked.visible = false;
      body.addChild(whole, cracked);
      swing.addChild(rope, body);
      // The two halves it splits into. They fly apart and drop out of the picture.
      const halves = [-1, 1].map((side) => {
        const g = app.sprite(art(side < 0 ? '-left' : '-right'), SIZE);
        g.visible = false;
        return { g, side, spin: rng.range(1.2, 2.2) * side };
      });
      /** The hit after which the crack shows: about half way to the burst. */
      const crackFrom = Math.ceil(plan.hits / 2);

      // Everything that flies out on the burst: paper and sweets.
      const debris = Array.from({ length: 40 }, (_, i) => {
        const sweet = i >= 22;
        const g = sweet
          ? app.sprite(symbolUrl(config, DEBRIS_SYMBOLS[i % 2]!), rng.range(40, 58), DEBRIS_SYMBOLS[i % 2])
          : new PIXI.Graphics().poly([-14, 10, 0, -16, 14, 10]).fill(colors[i % 4]!);
        const a = rng.range(-Math.PI, 0) + (sweet ? rng.range(-0.3, 0.3) : 0);
        const v = rng.range(260, 620);
        g.visible = false;
        app.stage.addChild(g);
        const vy = Math.sin(a) * v - 120;
        const floor = H - rng.range(26, 70) - CY;
        // When this piece reaches the floor: the positive root of 620t² + vy·t - floor = 0.
        const land = (-vy + Math.sqrt(vy * vy + 4 * 620 * floor)) / (2 * 620);
        return { g, vx: Math.cos(a) * v * 0.6, vy, spin: rng.range(-7, 7), land };
      });
      const chips = Array.from({ length: plan.hits * 5 }, (_, i) => {
        const g = new PIXI.Graphics().rect(-6, -6, 12, 12).fill(colors[i % 4]!);
        const a = rng.range(-Math.PI, 0);
        g.visible = false;
        app.stage.addChild(g);
        return {
          g,
          vx: Math.cos(a) * rng.range(120, 300),
          vy: Math.sin(a) * rng.range(120, 300),
          spin: rng.range(-9, 9),
          hit: Math.floor(i / 5),
        };
      });

      // The reveal: rays and the prize symbol, or nothing but sweets.
      const rays = new PIXI.Graphics();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        rays
          .poly([
            0,
            0,
            Math.cos(a - 0.11) * 260,
            Math.sin(a - 0.11) * 260,
            Math.cos(a + 0.11) * 260,
            Math.sin(a + 0.11) * 260,
          ])
          .fill({ color: p.gold, alpha: 0.5 });
      }
      rays.position.set(CX, CY);
      rays.visible = false;
      let prize: import('pixi.js').Container | null = null;
      if ('tier' in plan.inside) {
        const id = tierSymbolMap(tiers, skin, config).get(plan.inside.tier)!;
        prize = app.sprite(config.tierSymbols[plan.inside.tier]?.imageUrl ?? symbolUrl(config, id), 210, id);
      }
      const prizeScale = 1;
      if (prize) {
        prize.position.set(CX, CY);
        prize.visible = false;
      }
      app.stage.addChild(swing, ...halves.map((h) => h.g), rays);
      if (prize) app.stage.addChild(prize);

      const s: PinataScene = {
        hitTimes: [],
        instant: false,
        frame(now) {
          const n = s.hitTimes.length;
          const burstAt = n >= plan.hits ? s.hitTimes[plan.hits - 1]! : null;
          const sinceBurst = burstAt === null ? -1 : s.instant ? 9 : (now - burstAt) / 1000;
          // Pendulum: a gentle idle sway plus a decaying kick from each hit.
          let angle = s.instant ? 0 : Math.sin(now / 900) * 0.05;
          let squash = 0;
          s.hitTimes.forEach((at, i) => {
            const t = (now - at) / 1000;
            if (t < 0 || s.instant) return;
            angle += plan.swings[i]! * 0.42 * Math.exp(-2.2 * t) * Math.sin(7 * t);
            squash = Math.max(squash, 1 - t * 6);
          });
          swing.rotation = angle;
          body.scale.set(1 + 0.14 * Math.max(0, squash), 1 - 0.14 * Math.max(0, squash));
          cracked.visible = n >= crackFrom;
          whole.visible = !cracked.visible;
          for (const h of halves) {
            h.g.visible = sinceBurst >= 0 && sinceBurst < 1.6;
            if (!h.g.visible) continue;
            h.g.position.set(
              CX + h.side * 240 * sinceBurst,
              CY - 260 * sinceBurst + 900 * sinceBurst * sinceBurst,
            );
            h.g.rotation = h.spin * sinceBurst;
          }
          swing.visible = rope.visible = sinceBurst < 0;
          for (const c of chips) {
            const at = s.hitTimes[c.hit];
            const t = at === undefined || s.instant ? -1 : (now - at) / 1000;
            c.g.visible = t >= 0 && t < 0.9 && sinceBurst < 0;
            if (c.g.visible) {
              c.g.position.set(CX + c.vx * t, CY + c.vy * t + 700 * t * t);
              c.g.rotation = c.spin * t;
              c.g.alpha = 1 - t / 0.9;
            }
          }
          // Everything that bursts out falls to the floor and stays there, so the stage is never left
          // empty: a loss ends on a scatter of sweets and paper, a win on the prize above it.
          for (const d of debris) {
            d.g.visible = sinceBurst >= 0;
            if (!d.g.visible) continue;
            const t = Math.min(sinceBurst, d.land);
            d.g.position.set(Math.min(W - 24, Math.max(24, CX + d.vx * t)), CY + d.vy * t + 620 * t * t);
            d.g.rotation = d.spin * t;
          }
          if (prize) {
            prize.visible = rays.visible = sinceBurst >= 0;
            const grow = easeOutBack(clamp01(sinceBurst / 0.6));
            prize.scale.set(prizeScale * grow * (s.instant ? 1 : 1 + 0.04 * Math.sin(now / 200)));
            rays.rotation = s.instant ? 0 : now / 2600;
            rays.scale.set(grow);
          }
        },
      };
      return s;
    },
    [plan, skin, theme],
  );

  useEffect(() => {
    while (hitTimes.current.length < steps.step) {
      hitTimes.current.push(performance.now());
      sfx(hitTimes.current.length >= plan.hits ? 'smash' : 'whack');
    }
    const s = scene.current;
    if (!s) return;
    s.hitTimes = hitTimes.current;
    s.instant = pace !== 'normal';
  }, [steps.step, pace, status, built, scene, sfx, plan.hits]);

  const burst = steps.step >= plan.hits;
  const fell =
    'tier' in plan.inside
      ? `A prize fell out: ${tiers.find((t) => t.id === (plan.inside as { tier: string }).tier)?.name}`
      : 'Only sweets fell out';
  return (
    <div className="iw-pixi" data-iw-pinata data-pixi={status}>
      <style href="iw-pixi" precedence="iw">
        {pixiCss}
      </style>
      <div ref={host} className="iw-pixi-canvas" style={{ aspectRatio: `${W} / ${H}` }}>
        {status === 'failed' && <div className="iw-pixi-fallback">{burst ? fell : 'Piñata ready'}</div>}
        <button
          type="button"
          className="iw-pixi-tap"
          disabled={!interactive || burst}
          onClick={() => steps.advance()}
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>
      <div className="iw-pixi-actions" style={{ visibility: burst ? 'hidden' : undefined }}>
        <button
          type="button"
          className="iw-btn iw-btn-xl"
          disabled={!interactive || burst}
          onClick={() => steps.advance()}
          data-iw-action="hit"
          aria-label="Tap the piñata"
        >
          TAP
        </button>
      </div>
      {steps.done && <span className="iw-sr">{fell}</span>}
    </div>
  );
}
