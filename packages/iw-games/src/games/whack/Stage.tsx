import { useEffect, useRef } from 'react';
import type { StageProps } from '../../kit/game';
import { tierSymbolMap } from '../../kit/game';
import { clamp01, easeOutBack, pixiCss, symbolFactory, usePixiScene } from '../../kit/pixi';
import type { Scene } from '../../kit/pixi';
import { useSteps } from '../../kit/steps';
import { HOLES } from './plan';
import type { WhackPlan } from './plan';

const css = /* css */ `
.iw-whack-holes{position:absolute;inset:27% 2.5% 0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)}
.iw-whack-holes button{appearance:none;border:0;background:transparent;padding:0;cursor:pointer;border-radius:24px;min-width:44px;min-height:44px}
`;

const W = 600;
const H = 600;
const hex = (c: string | undefined) => parseInt((c ?? '#ffffff').slice(1), 16);
const holeX = (i: number) => 110 + (i % 3) * 190;
const holeY = (i: number) => 250 + Math.floor(i / 3) * 150;
const RISE = 170;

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
      const p = theme.pixi;
      const sym = symbolFactory(PIXI);
      const look = skin.look;
      app.stage.addChild(
        new PIXI.Graphics()
          .rect(0, 0, W, H)
          .fill(hex(look.ground))
          .rect(0, 0, W, 150)
          .fill(hex(look.groundDark)),
      );
      const critters = Array.from({ length: HOLES }, (_, i) => {
        const x = holeX(i);
        const y = holeY(i);
        app.stage.addChild(new PIXI.Graphics().ellipse(x, y, 78, 30).fill(hex(look.hole)));
        const c = new PIXI.Container();
        c.position.set(x, y + RISE);
        const g = new PIXI.Graphics()
          .roundRect(-52, -78, 104, 170, 50)
          .fill(hex(look.body))
          .ellipse(0, 4, 32, 40)
          .fill(hex(look.belly));
        if (look.critter === 'alien')
          g.rect(-3, -112, 6, 36)
            .fill(hex(look.body))
            .circle(0, -116, 10)
            .fill(p.gold)
            .ellipse(0, -36, 34, 20)
            .fill(0xffffff)
            .circle(0, -36, 11)
            .fill(0x1a1a2e);
        else
          g.circle(-40, -70, 16)
            .fill(hex(look.body))
            .circle(40, -70, 16)
            .fill(hex(look.body))
            .circle(-18, -44, 8)
            .fill(0x1a1a2e)
            .circle(18, -44, 8)
            .fill(0x1a1a2e)
            .circle(-16, -47, 3)
            .fill(0xffffff)
            .circle(20, -47, 3)
            .fill(0xffffff)
            .ellipse(0, -24, 12, 8)
            .fill(0xf28b82)
            .rect(-7, -16, 6, 9)
            .fill(0xffffff)
            .rect(1, -16, 6, 9)
            .fill(0xffffff);
        c.addChild(g);
        // The sign the last critter holds up.
        const sign = new PIXI.Container();
        sign.visible = false;
        sign.addChild(
          new PIXI.Graphics()
            .rect(-4, -120, 8, 60)
            .fill(0x8a6a4a)
            .roundRect(-58, -212, 116, 100, 16)
            .fill(p.surface)
            .stroke({ width: 5, color: 'tier' in plan.holds ? p.gold : p.line }),
        );
        if ('tier' in plan.holds) {
          const icon = sym(tierSymbolMap(tiers, skin, config).get(plan.holds.tier)!, 76);
          icon.position.set(0, -162);
          sign.addChild(icon);
        } else
          sign.addChild(
            new PIXI.Graphics()
              .circle(0, -162, 26)
              .stroke({ width: 7, color: p.muted })
              .rect(-14, -166, 28, 8)
              .fill(p.muted),
          );
        const stars = new PIXI.Graphics();
        for (let k = 0; k < 5; k++)
          stars.circle(Math.cos(k * 1.26) * 60, -70 + Math.sin(k * 1.26) * 44, 7).fill(p.text);
        stars.position.set(x, y);
        stars.visible = false;
        // Ground drawn over the part of the critter below the hole's front edge (cheaper than clipping).
        const cover: number[] = [x - 100, y];
        for (let k = 0; k <= 12; k++)
          cover.push(x - 78 * Math.cos((k / 12) * Math.PI), y + 30 * Math.sin((k / 12) * Math.PI));
        cover.push(x + 100, y, x + 100, y + 190, x - 100, y + 190);
        app.stage.addChild(c, new PIXI.Graphics().poly(cover).fill(hex(look.ground)), stars);
        c.addChild(sign);
        return { c, g, sign, stars, x, y };
      });
      const s: WhackScene = {
        startAt: null,
        whacks: [],
        instant: false,
        frame(now) {
          const t = s.startAt === null ? -1 : s.instant ? plan.finale.at + 5000 : now - s.startAt;
          critters.forEach((cr, hole) => {
            let up = 0;
            let bonk = 0;
            for (const pop of plan.pops) {
              if (pop.hole !== hole || t < pop.at || t > pop.at + pop.up) continue;
              const local = t - pop.at;
              up = Math.min(clamp01(local / 140), clamp01((pop.up - local) / 140));
              const hit = s.whacks.find((w) => w.hole === hole && w.at >= pop.at && w.at <= pop.at + pop.up);
              if (hit) {
                const since = t - hit.at;
                bonk = Math.max(0, 1 - since / 260);
                up *= clamp01(1 - since / 160);
                cr.stars.visible = since < 420;
                cr.stars.alpha = clamp01(1 - since / 420);
                cr.stars.rotation = since / 200;
              }
            }
            const finale = hole === plan.finale.hole && t >= plan.finale.at;
            if (finale) up = easeOutBack(clamp01((t - plan.finale.at) / 420));
            if (up === 0 && !finale) cr.stars.visible = false;
            cr.sign.visible = finale;
            cr.c.y = cr.y + RISE - up * (RISE + 26);
            cr.g.scale.set(1 + bonk * 0.18, 1 - bonk * 0.3);
          });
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
