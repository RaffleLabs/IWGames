import { useEffect, useRef } from 'react';
import { asset, symbolUrl } from '../../kit/config';
import type { StageProps } from '../../kit/game';
import { tierSymbolMap } from '../../kit/game';
import { clamp01, easeOutBack, pixiCss, usePixiScene } from '../../kit/pixi';
import type { Scene } from '../../kit/pixi';
import { useSteps } from '../../kit/steps';
import { HOLES } from './plan';
import type { WhackPlan } from './plan';

const css = /* css */ `
.iw-whack-holes{position:absolute;inset:11% 2.5% 4%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)}
.iw-whack-holes button{appearance:none;border:0;background:transparent;padding:0;cursor:pointer;border-radius:24px;min-width:44px;min-height:44px}
`;

const W = 600;
const H = 600;
const hex = (c: string | undefined) => parseInt((c ?? '#ffffff').slice(1), 16);
const holeX = (i: number) => 110 + (i % 3) * 190;
const holeY = (i: number) => 228 + Math.floor(i / 3) * 160;
/** Drawn size of a character picture (they are square, standing on their bottom edge). */
const SIZE = 200;
/** How much larger the sign holder is drawn. */
const FINALE = 1.6;

type Whack = { hole: number; at: number };
type WhackScene = Scene & { startAt: number | null; whacks: Whack[]; instant: boolean };

export function WhackStage({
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
}: StageProps<WhackPlan>) {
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
  const startAt = useRef<number | null>(null);
  const whacks = useRef<Whack[]>([]);

  const { scene, status, built } = usePixiScene<WhackScene>(
    host,
    W,
    H,
    (PIXI, app) => {
      const look = skin.look;
      const art = (name: string) => asset(config, `characters/${look.critter}-${name}.webp`);
      // Flat colour first, so there is ground to stand on before (or without) the picture.
      app.stage.addChild(
        new PIXI.Graphics().rect(0, 0, W, H).fill(hex(look.ground)),
        app.image(asset(config, look.texture!), 0, 0, W, H),
      );
      /** A picture standing on a point: it grows and squashes from its feet. */
      const standing = (name: string) => {
        const g = app.sprite(art(name), SIZE);
        g.pivot.set(0, SIZE / 2);
        g.visible = false;
        return g;
      };
      const critters = Array.from({ length: HOLES }, (_, i) => {
        const x = holeX(i);
        const y = holeY(i);
        // The empty hole. The pictures bring their own mound, which covers it while they are up.
        app.stage.addChild(
          new PIXI.Graphics()
            .ellipse(x, y - 14, 70, 24)
            .fill(hex(look.rim))
            .ellipse(x, y - 16, 58, 17)
            .fill(hex(look.hole)),
        );
        const up = standing('up');
        const bonked = standing('bonked');
        up.position.set(x, y);
        bonked.position.set(x, y);
        app.stage.addChild(up, bonked);
        return { up, bonked, x, y };
      });
      // The last one, holding the sign. Drawn larger and on top of everything, kept inside the picture.
      const fx = Math.min(W - 136, Math.max(104, holeX(plan.finale.hole)));
      const finale = new PIXI.Container();
      finale.position.set(fx, holeY(plan.finale.hole));
      finale.visible = false;
      const holder = app.sprite(art('sign'), SIZE);
      holder.position.set(0, -SIZE / 2);
      finale.addChild(holder);
      if ('tier' in plan.holds) {
        const id = tierSymbolMap(tiers, skin, config).get(plan.holds.tier)!;
        const icon = app.sprite(
          config.tierSymbols[plan.holds.tier]?.imageUrl ?? symbolUrl(config, id),
          SIZE * Number(look.signSize),
          id,
        );
        icon.position.set((Number(look.signX) - 0.5) * SIZE, (Number(look.signY) - 1) * SIZE);
        finale.addChild(icon);
      }
      app.stage.addChild(finale);
      const s: WhackScene = {
        startAt: null,
        whacks: [],
        instant: false,
        frame(now) {
          const t = s.startAt === null ? -1 : s.instant ? plan.finale.at + 5000 : now - s.startAt;
          critters.forEach((cr, hole) => {
            let up = 0;
            let bonk = 0;
            let dizzy = false;
            for (const pop of plan.pops) {
              if (pop.hole !== hole || t < pop.at || t > pop.at + pop.up) continue;
              const local = t - pop.at;
              up = Math.min(clamp01(local / 140), clamp01((pop.up - local) / 140));
              const hit = s.whacks.find((w) => w.hole === hole && w.at >= pop.at && w.at <= pop.at + pop.up);
              if (hit) {
                const since = t - hit.at;
                dizzy = true;
                bonk = Math.max(0, 1 - since / 260);
                up = Math.min(up, clamp01(1 - (since - 320) / 160));
              }
            }
            // The one in the last hole steps aside for the sign holder.
            if (hole === plan.finale.hole && t >= plan.finale.at) up = 0;
            cr.up.visible = up > 0 && !dizzy;
            cr.bonked.visible = up > 0 && dizzy;
            const shown = dizzy ? cr.bonked : cr.up;
            shown.scale.set(up * (1 + bonk * 0.16), up * (1 - bonk * 0.24));
          });
          const rise = t >= plan.finale.at ? easeOutBack(clamp01((t - plan.finale.at) / 420)) : 0;
          finale.visible = rise > 0;
          finale.scale.set(FINALE * rise);
        },
      };
      return s;
    },
    [plan, skin, theme],
  );

  useEffect(() => {
    if (steps.step >= 1 && startAt.current === null) startAt.current = performance.now();
    const s = scene.current;
    if (!s) return;
    s.startAt = startAt.current;
    s.whacks = whacks.current;
    s.instant = pace !== 'normal';
  }, [steps.step, pace, status, built, scene]);

  const tap = (hole: number) => {
    if (!interactive) return;
    sfx('whack');
    if (steps.step === 0) steps.advance();
    else steps.touch();
    if (startAt.current !== null) {
      whacks.current.push({ hole, at: performance.now() - startAt.current });
      if (whacks.current.length > 40) whacks.current.splice(0, whacks.current.length - 40);
    }
  };

  const sign =
    'tier' in plan.holds
      ? `The last one holds up a prize: ${tiers.find((t) => t.id === (plan.holds as { tier: string }).tier)?.name}`
      : 'The last one holds up an empty sign';
  return (
    <div className="iw-pixi" data-iw-whack data-pixi={status} style={{ gridTemplateRows: 'minmax(0,1fr)' }}>
      <style href="iw-pixi" precedence="iw">
        {pixiCss + css}
      </style>
      <div
        ref={host}
        className="iw-pixi-canvas"
        style={{ aspectRatio: `${W} / ${H}`, borderRadius: '7%', overflow: 'hidden' }}
      >
        {status === 'failed' && <div className="iw-pixi-fallback">{steps.done ? sign : 'Round ready'}</div>}
        <div className="iw-whack-holes">
          {Array.from({ length: HOLES }, (_, i) => (
            <button
              key={i}
              type="button"
              disabled={!interactive}
              onClick={() => tap(i)}
              data-hole={i}
              aria-label={`Hole ${i + 1}`}
            />
          ))}
        </div>
      </div>
      {steps.done && <span className="iw-sr">{sign}</span>}
    </div>
  );
}
