import { useEffect, useRef } from 'react';
import { symbolUrl } from '../../kit/config';
import type { StageProps } from '../../kit/game';
import { tierSymbolMap } from '../../kit/game';
import { clamp01, pixiCss, usePixiScene } from '../../kit/pixi';
import type { Scene } from '../../kit/pixi';
import { useSteps } from '../../kit/steps';
import type { Palette } from '../../kit/theme';
import { landingSlot } from './plan';
import type { PlinkoPlan } from './plan';

const labelCss = /* css */ `
.iw-plinko-labels{position:absolute;display:flex;pointer-events:none}
.iw-plinko-labels span{flex:1;min-width:0;text-align:center;font-weight:800;font-size:min(14px,2.9cqw);line-height:1;color:var(--iw-on-highlight);white-space:nowrap;overflow:hidden}
.iw-plinko-labels span[data-top="1"]{color:var(--iw-on-gold)}
`;

const W = 600;
const H = 660;
const PEG_TOP = 90;
const PEG_BOTTOM = 500;
const SLOT_Y = 560;

type PlinkoScene = Scene & { dropAt: number | null; instant: boolean; done: boolean };

export function PlinkoStage({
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
}: StageProps<PlinkoPlan>) {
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
  const dropAt = useRef<number | null>(null);
  const sfxRef = useRef(sfx);
  sfxRef.current = sfx;
  const landed = landingSlot(plan.path);

  const { scene, status, built } = usePixiScene<PlinkoScene>(
    host,
    W,
    H,
    (PIXI, app) => {
      const p = theme.pixi;
      const col = (k: string | undefined) => p[(k as keyof Palette) ?? 'glow'];
      const symbols = tierSymbolMap(tiers, skin, config);
      const rows = plan.path.length;
      const n = plan.slots.length;
      const dx = (W - 40) / n;
      const dy = (PEG_BOTTOM - PEG_TOP) / Math.max(1, rows - 1);
      const pegR = Math.min(9, dx * 0.16);
      const ballR = Math.min(17, dx * 0.3);
      const pegX = (row: number, k: number) => W / 2 + (k - row / 2) * dx;
      const slotX = (i: number) => W / 2 + (i - (n - 1) / 2) * dx;

      app.stage.addChild(
        new PIXI.Graphics()
          .roundRect(6, 6, W - 12, H - 12, 34)
          .fill(col(skin.look.board))
          .stroke({ width: 5, color: p.highlight }),
      );
      // Slots.
      const glowBin = new PIXI.Graphics()
        .roundRect(slotX(landed) - dx / 2 + 3, SLOT_Y - 26, dx - 6, 110, 12)
        .stroke({ width: 6, color: p.text });
      glowBin.alpha = 0;
      plan.slots.forEach((s, i) => {
        const isTop = 'tier' in s && s.tier === tiers[0]!.id;
        const bin = new PIXI.Graphics()
          .roundRect(slotX(i) - dx / 2 + 3, SLOT_Y - 26, dx - 6, 110, 12)
          .fill('tier' in s ? (isTop ? p.gold : p.highlight) : p.base)
          .stroke({ width: 2, color: 'tier' in s ? p.base : p.line });
        app.stage.addChild(bin);
        if ('tier' in s) {
          const id = symbols.get(s.tier)!;
          const icon = app.sprite(
            config.tierSymbols[s.tier]?.imageUrl ?? symbolUrl(config, id),
            Math.min(dx * 0.78, 50),
            id,
          );
          icon.position.set(slotX(i), SLOT_Y + 12);
          app.stage.addChild(icon);
        }
      });
      app.stage.addChild(glowBin);
      // Pegs.
      const pegs: { g: import('pixi.js').Graphics; hitAt: number; scale: number }[][] = [];
      for (let r = 0; r < rows; r++) {
        pegs.push(
          Array.from({ length: r + 1 }, (_, k) => {
            const g = new PIXI.Graphics()
              .circle(0, 0, pegR)
              .fill(col(skin.look.peg))
              .circle(-pegR * 0.3, -pegR * 0.3, pegR * 0.35)
              .fill(0xffffff);
            g.position.set(pegX(r, k), PEG_TOP + r * dy);
            app.stage.addChild(g);
            return { g, hitAt: -1, scale: 1 };
          }),
        );
      }
      // The scripted route: start, the peg struck on each row, then the slot.
      const points: { x: number; y: number }[] = [{ x: W / 2, y: 20 }];
      let k = 0;
      for (let r = 0; r < rows; r++) {
        points.push({ x: pegX(r, k), y: PEG_TOP + r * dy - pegR - ballR });
        k += plan.path[r]!;
      }
      points.push({ x: slotX(k), y: SLOT_Y - 2 });
      const ends: number[] = [];
      plan.hops.reduce((acc, h) => (ends.push(acc + h), acc + h), 0);

      const ball = skin.look.ballSymbol
        ? app.sprite(symbolUrl(config, skin.look.ballSymbol), ballR * 2.8, skin.look.ballSymbol)
        : new PIXI.Graphics()
            .circle(0, 0, ballR)
            .fill(col(skin.look.ball))
            .circle(-ballR * 0.35, -ballR * 0.35, ballR * 0.3)
            .fill(0xffffff);
      const baseScale = ball.scale.x;
      ball.position.set(points[0]!.x, points[0]!.y);
      app.stage.addChild(ball);
      let lastHop = -1;

      const s: PlinkoScene = {
        dropAt: null,
        instant: false,
        done: false,
        frame(now) {
          const total = ends[ends.length - 1]!;
          const elapsed = s.dropAt === null ? -1 : s.instant ? total : Math.min(total, now - s.dropAt);
          if (elapsed < 0) {
            ball.position.set(W / 2 + (s.instant ? 0 : Math.sin(now / 500) * 6), 20);
          } else {
            let hop = ends.findIndex((e) => elapsed < e);
            if (hop === -1) hop = ends.length - 1;
            const start = hop === 0 ? 0 : ends[hop - 1]!;
            const t = clamp01((elapsed - start) / plan.hops[hop]!);
            const a = points[hop]!;
            const b = points[hop + 1]!;
            const lift = hop === 0 ? 0 : hop === ends.length - 1 ? dy * 0.25 : dy * 0.5;
            ball.x = a.x + (b.x - a.x) * (hop === 0 ? 0 : t);
            ball.y = a.y + (b.y - a.y) * t * t - lift * 4 * t * (1 - t) * (1 - t);
            if (!skin.look.ballSymbol)
              ball.scale.set(
                baseScale * (1 + 0.12 * Math.max(0, 1 - t * 6)),
                baseScale * (1 - 0.12 * Math.max(0, 1 - t * 6)),
              );
            else ball.rotation = elapsed / 180;
            if (hop !== lastHop && !s.instant) {
              if (hop > 0) {
                let kk = 0;
                for (let r = 0; r < hop - 1; r++) kk += plan.path[r]!;
                const peg = pegs[hop - 1]?.[kk];
                if (peg) peg.hitAt = now;
                sfxRef.current('bounce');
              }
              lastHop = hop;
            }
          }
          for (const row of pegs)
            for (const peg of row) {
              const scale = peg.hitAt < 0 ? 1 : 1 + 0.6 * Math.max(0, 1 - (now - peg.hitAt) / 220);
              if (scale !== peg.scale) peg.g.scale.set((peg.scale = scale));
            }
          glowBin.alpha = s.done ? (s.instant ? 1 : 0.6 + 0.4 * Math.sin(now / 150)) : 0;
        },
      };
      return s;
    },
    [plan, skin, theme],
  );

  useEffect(() => {
    if (steps.step >= 1 && dropAt.current === null) {
      dropAt.current = performance.now();
      if (pace === 'normal') sfx('drop');
    }
    const s = scene.current;
    if (!s) return;
    s.dropAt = dropAt.current;
    s.instant = pace !== 'normal';
    s.done = steps.done;
  }, [steps.step, steps.done, pace, status, built, scene, sfx]);

  const slot = plan.slots[landed]!;
  const landedText =
    'tier' in slot ? (tiers.find((t) => t.id === slot.tier)?.name ?? 'a prize') : 'an empty slot';
  return (
    <div className="iw-pixi" data-iw-plinko data-pixi={status}>
      <style href="iw-pixi" precedence="iw">
        {pixiCss + labelCss}
      </style>
      <div ref={host} className="iw-pixi-canvas" style={{ aspectRatio: `${W} / ${H}` }}>
        {status === 'failed' && (
          <div className="iw-pixi-fallback">
            {steps.done ? `The ball landed in ${landedText}` : 'Board ready'}
          </div>
        )}
        <div
          className="iw-plinko-labels"
          aria-hidden="true"
          style={{
            top: `${((SLOT_Y + 44) / H) * 100}%`,
            left: `${(20 / W) * 100}%`,
            right: `${(20 / W) * 100}%`,
          }}
        >
          {plan.slots.map((sl, i) => {
            const tier = 'tier' in sl ? tiers.find((t) => t.id === sl.tier) : undefined;
            return (
              <span key={i} data-top={tier && tier.id === tiers[0]!.id ? 1 : 0}>
                {/* With many slots there is no room for words: the symbols carry it. */}
                {tier && plan.slots.length <= 11
                  ? (tier.valueLabel ?? (tier.name.length <= 6 ? tier.name : ''))
                  : ''}
              </span>
            );
          })}
        </div>
      </div>
      <div className="iw-pixi-actions">
        <button
          type="button"
          className="iw-btn iw-btn-xl"
          disabled={!interactive || steps.step >= 1}
          onClick={() => steps.advance() && sfx('tap')}
          data-iw-action="drop"
        >
          DROP
        </button>
      </div>
      {steps.done && <span className="iw-sr">The ball landed in {landedText}</span>}
    </div>
  );
}
