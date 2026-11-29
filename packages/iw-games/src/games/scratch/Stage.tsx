import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { StageProps } from '../../kit/game';
import { cellSymbol } from '../../kit/game';
import { useSteps } from '../../kit/steps';
import { Sym } from '../../kit/Sym';
import { symbolArt } from '../../art/symbols';
import { matchedTier, PANELS } from './plan';
import type { ScratchPlan } from './plan';

const css = /* css */ `
.iw-scratch{position:absolute;inset:0;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:3%}
.iw-scratch-card{position:relative;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:3.2%;padding:4.5%;border-radius:7%;background:linear-gradient(160deg,var(--iw-surface),var(--iw-surface2));border:2px solid var(--iw-line);box-shadow:0 18px 40px -18px rgba(0,0,0,.6),inset 0 2px 0 rgba(255,255,255,.12);touch-action:none}
.iw-scratch-card[data-card="ticket"]{border-style:dashed;border-color:var(--iw-gold)}
.iw-scratch-cell{position:relative;appearance:none;border:0;padding:12%;margin:0;border-radius:16%;background:radial-gradient(circle at 50% 35%,var(--iw-surface),var(--iw-base));box-shadow:inset 0 3px 8px rgba(0,0,0,.35);cursor:pointer;overflow:hidden;min-width:44px;min-height:44px;font:inherit;color:inherit}
.iw-scratch-cell canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;transition:opacity .28s,transform .28s;pointer-events:none}
.iw-scratch-cell[data-open="1"] canvas{opacity:0;transform:scale(1.12)}
.iw-scratch-cell[data-open="1"] .iw-sym{animation:iw-squash .4s cubic-bezier(.3,1.5,.5,1)}
.iw-scratch-cell[data-open="0"] .iw-sym{visibility:hidden}
.iw-scratch-cell[data-match="1"]{box-shadow:inset 0 0 0 4px var(--iw-gold),0 0 22px var(--iw-glow)}
.iw-scratch-cell[data-match="1"] .iw-sym{animation:iw-pulse .7s ease-in-out infinite}
.iw-scratch-cell[data-match="0"]{opacity:.45}
.iw-scratch-tick{position:absolute;right:6%;top:6%;width:26%;height:26%;border-radius:50%;background:var(--iw-gold);color:var(--iw-on-gold);display:grid;place-items:center;font-size:clamp(10px,3cqmin,16px);font-weight:900;animation:iw-pop .35s both}
.iw-fleck{position:absolute;left:50%;top:50%;width:9%;height:9%;border-radius:2px;background:var(--iw-glow);pointer-events:none;animation:iw-fleck .5s ease-out both}
@keyframes iw-fleck{from{transform:translate(-50%,-50%) rotate(0);opacity:1}to{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) rotate(200deg);opacity:0}}
.iw-scratch-actions{display:flex;justify-content:center}
`;

const RES = 120;
const GRID = 6;

function paintFoil(canvas: HTMLCanvasElement, a: string, b: string, ink: string, index: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = RES;
  canvas.height = RES;
  const g = ctx.createLinearGradient(0, 0, RES, RES);
  g.addColorStop(0, a);
  g.addColorStop(0.5, b);
  g.addColorStop(1, a);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, RES, RES);
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#ffffff';
  for (let i = -RES; i < RES * 2; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i + (index % 3) * 5, 0);
    ctx.lineTo(i + 6 + (index % 3) * 5, 0);
    ctx.lineTo(i - RES + 6, RES);
    ctx.lineTo(i - RES, RES);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = ink;
  ctx.font = '900 54px ui-rounded, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', RES / 2, RES / 2 + 3);
}

export function ScratchStage({
  plan,
  tiers,
  config,
  skin,
  interactive,
  pace,
  sfx,
  onStart,
  onDone,
}: StageProps<ScratchPlan>) {
  const steps = useSteps({
    total: PANELS,
    interactive,
    pace,
    autoGap: (i) => plan.gaps[i] ?? 300,
    settle: plan.settle,
    onStart,
    onDone,
  });
  const [open, setOpen] = useState<number[]>([]);
  const openRef = useRef<number[]>([]);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const coverage = useRef<Set<number>[]>(Array.from({ length: PANELS }, () => new Set<number>()));
  const lastScratch = useRef(0);

  useEffect(() => {
    canvases.current.forEach(
      (c, i) => c && paintFoil(c, skin.look.foilA!, skin.look.foilB!, skin.look.foilInk!, i),
    );
  }, [skin]);

  const uncover = useCallback(
    (i: number) => {
      if (openRef.current.includes(i)) return false;
      openRef.current = [...openRef.current, i];
      setOpen(openRef.current);
      sfx('pop');
      return true;
    },
    [sfx],
  );

  // The step counter is the truth. If it is ahead of what is uncovered (auto-play, "scratch all",
  // idle), uncover panels in the plan's order until they agree.
  useEffect(() => {
    while (openRef.current.length < steps.step) {
      const nextIndex = plan.autoOrder.find((i) => !openRef.current.includes(i));
      if (nextIndex === undefined) break;
      uncover(nextIndex);
    }
  }, [steps.step, plan.autoOrder, uncover]);

  const reveal = (i: number) => {
    if (!interactive) return;
    if (uncover(i)) steps.advance();
  };

  const scratchAt = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || (e.pointerType === 'mouse' && e.buttons === 0)) return;
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-panel]');
    if (!target) return;
    const i = Number(target.dataset.panel);
    const canvas = canvases.current[i];
    if (!canvas || openRef.current.includes(i)) return;
    const rect = target.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * RES;
    const y = ((e.clientY - rect.top) / rect.height) * RES;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, RES * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    const cell = RES / GRID;
    for (let gy = 0; gy < GRID; gy++)
      for (let gx = 0; gx < GRID; gx++)
        if (Math.hypot((gx + 0.5) * cell - x, (gy + 0.5) * cell - y) < RES * 0.22)
          coverage.current[i]!.add(gy * GRID + gx);
    steps.touch();
    const now = performance.now();
    if (now - lastScratch.current > 80) {
      lastScratch.current = now;
      sfx('scratch');
    }
    if (coverage.current[i]!.size >= GRID * GRID * 0.5) reveal(i);
  };

  const allOpen = open.length >= PANELS;
  const matched = allOpen ? matchedTier(plan.cells) : null;

  return (
    <div className="iw-scratch" data-iw-scratch>
      <style href="iw-scratch" precedence="iw">
        {css}
      </style>
      <div
        className="iw-scratch-card"
        data-card={skin.look.card}
        onPointerDown={scratchAt}
        onPointerMove={scratchAt}
      >
        {plan.cells.map((cell, i) => {
          const isOpen = open.includes(i);
          const sym = cellSymbol(cell, tiers, skin, config);
          const image = 'tier' in cell ? config.tierSymbols[cell.tier]?.imageUrl : undefined;
          const tierName = 'tier' in cell ? tiers.find((t) => t.id === cell.tier)?.name : undefined;
          const label = image && tierName ? tierName : symbolArt(sym).label;
          const isMatch = matched !== null && 'tier' in cell && cell.tier === matched;
          return (
            <button
              key={i}
              type="button"
              className="iw-scratch-cell"
              data-panel={i}
              data-open={isOpen ? 1 : 0}
              data-match={matched !== null ? (isMatch ? 1 : 0) : undefined}
              aria-label={
                isOpen
                  ? `Panel ${i + 1}: ${label}${isMatch ? ', match' : ''}`
                  : `Panel ${i + 1}: covered. Scratch or press to reveal`
              }
              onClick={(e) => e.detail === 0 && reveal(i)}
            >
              <Sym id={sym} imageUrl={image} hidden />
              <canvas ref={(el) => void (canvases.current[i] = el)} aria-hidden="true" />
              {isOpen &&
                pace === 'normal' &&
                !allOpen &&
                [0, 1, 2, 3, 4, 5].map((k) => (
                  <span
                    key={k}
                    className="iw-fleck"
                    style={{
                      ['--dx' as string]: `${Math.cos(k * 1.05 + i) * 320}%`,
                      ['--dy' as string]: `${Math.sin(k * 1.05 + i) * 320}%`,
                    }}
                  />
                ))}
              {isMatch && (
                <span className="iw-scratch-tick" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="iw-scratch-actions" style={{ visibility: allOpen ? 'hidden' : undefined }}>
        <button
          type="button"
          className="iw-btn"
          disabled={!interactive || allOpen}
          onClick={() => steps.advance(PANELS)}
          data-iw-action="scratch-all"
        >
          Scratch all
        </button>
      </div>
    </div>
  );
}
