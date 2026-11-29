import { useCallback, useEffect, useRef, useState } from 'react';
import type { StageProps } from '../../kit/game';
import { cellSymbol } from '../../kit/game';
import { useSteps } from '../../kit/steps';
import { Sym } from '../../kit/Sym';
import { symbolArt } from '../../art/symbols';
import { matchedGem, PICKS, TILES } from './plan';
import type { GemsPlan } from './plan';

const css = /* css */ `
.iw-gems{position:absolute;inset:0;display:grid;grid-template-rows:auto minmax(0,1fr);gap:3%}
.iw-gems-left{justify-self:center;font-weight:900;font-style:italic;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--iw-text);padding:6px 16px;border-radius:999px;border:2px solid var(--iw-highlight);box-shadow:0 0 14px -4px var(--iw-glow)}
.iw-gems-left b{color:var(--iw-accent-text);margin-left:6px;font-size:15px}
.iw-gems-grid{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr);gap:3%;padding:4%;aspect-ratio:1;height:100%;max-width:100%;justify-self:center}
.iw-gem{position:relative;appearance:none;border:0;padding:0;margin:0;background:none;cursor:pointer;min-width:44px;min-height:44px;perspective:400px;font:inherit;color:inherit;border-radius:var(--shape)}
.iw-gem-in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .45s cubic-bezier(.3,1.4,.5,1)}
.iw-gem[data-open="1"] .iw-gem-in{transform:rotateY(180deg)}
.iw-gem-face{position:absolute;inset:0;border-radius:var(--shape);backface-visibility:hidden;display:grid;place-items:center}
.iw-gem-back{background:radial-gradient(120% 90% at 30% 12%,rgba(255,255,255,.55),transparent 42%),linear-gradient(160deg,var(--tile-a),var(--tile-b));box-shadow:inset 0 2px 0 rgba(255,255,255,.45),inset 0 -5px 0 rgba(0,0,0,.22),0 6px 12px -6px rgba(0,0,0,.7),0 0 14px -6px var(--iw-glow);text-shadow:0 1px 0 rgba(255,255,255,.35);color:var(--tile-ink);font-weight:900;font-size:clamp(14px,5cqmin,26px)}
.iw-gem-front{transform:rotateY(180deg);padding:8%;background:radial-gradient(circle at 50% 40%,color-mix(in oklab,var(--iw-highlight) 20%,var(--iw-base)),var(--iw-base) 75%);box-shadow:inset 0 3px 10px rgba(0,0,0,.55),inset 0 0 0 2px color-mix(in oklab,var(--iw-highlight) 45%,transparent)}
.iw-gem:not([data-open="1"]):not(:disabled):active .iw-gem-in{transform:scale(.92)}
.iw-gem[data-locked="1"] .iw-gem-back{opacity:.35;box-shadow:none}
.iw-gem[data-match="1"] .iw-gem-front{box-shadow:inset 0 0 0 4px var(--iw-gold),0 0 22px var(--iw-glow)}
.iw-gem[data-match="1"] .iw-sym{animation:iw-pulse .7s ease-in-out infinite}
.iw-gem[data-match="0"] .iw-gem-front{opacity:.5}
.iw-gem-tick{position:absolute;right:-4%;top:-4%;width:32%;height:32%;border-radius:50%;background:var(--iw-gold);color:var(--iw-on-gold);display:grid;place-items:center;font-size:clamp(10px,3cqmin,15px);font-weight:900;animation:iw-pop .35s both;transform:translateZ(1px)}
.iw-root[data-iw-pace="calm"] .iw-gem-in,.iw-root[data-iw-reduced="1"] .iw-gem-in{transition:none!important}
`;

export function GemsStage({
  plan,
  tiers,
  config,
  skin,
  interactive,
  pace,
  sfx,
  onStart,
  onDone,
}: StageProps<GemsPlan>) {
  const steps = useSteps({
    total: PICKS,
    interactive,
    pace,
    autoGap: (i) => plan.gaps[i] ?? 500,
    settle: plan.settle,
    onStart,
    onDone,
  });
  /** opened[k] = the tile the k-th pick landed on. */
  const [opened, setOpened] = useState<number[]>([]);
  const ref = useRef<number[]>([]);

  const open = useCallback(
    (tile: number) => {
      if (ref.current.includes(tile) || ref.current.length >= PICKS) return false;
      ref.current = [...ref.current, tile];
      setOpened(ref.current);
      sfx('pop');
      return true;
    },
    [sfx],
  );

  useEffect(() => {
    while (ref.current.length < steps.step) {
      const tile =
        plan.autoTiles.find((t) => !ref.current.includes(t)) ??
        Array.from({ length: TILES }, (_, i) => i).find((t) => !ref.current.includes(t));
      if (tile === undefined || !open(tile)) break;
    }
  }, [steps.step, plan.autoTiles, open]);

  const pick = (tile: number) => {
    if (interactive && open(tile)) steps.advance();
  };

  const full = opened.length >= PICKS;
  const matched = full ? matchedGem(plan.picks) : null;

  return (
    <div
      className="iw-gems"
      data-iw-gems
      style={{
        ['--tile-a' as string]: skin.look.tileA,
        ['--tile-b' as string]: skin.look.tileB,
        ['--tile-ink' as string]: skin.look.tileInk,
        ['--shape' as string]: skin.look.shape,
      }}
    >
      <style href="iw-gems" precedence="iw">
        {css}
      </style>
      <div className="iw-gems-left" data-iw-picks-left={PICKS - opened.length}>
        Picks left <b>{PICKS - opened.length}</b>
      </div>
      <div className="iw-gems-grid iw-panel">
        {Array.from({ length: TILES }, (_, tile) => {
          const k = opened.indexOf(tile);
          const cell = k >= 0 ? plan.picks[k]! : null;
          const sym = cell ? cellSymbol(cell, tiers, skin, config) : null;
          const image = cell && 'tier' in cell ? config.tierSymbols[cell.tier]?.imageUrl : undefined;
          const isMatch = matched !== null && cell !== null && 'tier' in cell && cell.tier === matched;
          return (
            <button
              key={tile}
              type="button"
              className="iw-gem"
              data-tile={tile}
              data-open={cell ? 1 : 0}
              data-locked={!cell && full ? 1 : 0}
              data-match={cell && matched !== null ? (isMatch ? 1 : 0) : undefined}
              disabled={!cell && (full || !interactive)}
              aria-label={
                cell && sym
                  ? `Tile ${tile + 1}: ${(image && 'tier' in cell! && tiers.find((t) => t.id === (cell as { tier: string }).tier)?.name) || symbolArt(sym).label}${isMatch ? ', match' : ''}`
                  : `Tile ${tile + 1}: hidden`
              }
              onClick={() => pick(tile)}
            >
              <span className="iw-gem-in">
                <span className="iw-gem-face iw-gem-back" aria-hidden="true">
                  ?
                </span>
                <span className="iw-gem-face iw-gem-front">
                  {sym && <Sym id={sym} base={config.assetBase} imageUrl={image} hidden />}
                </span>
              </span>
              {isMatch && (
                <span className="iw-gem-tick" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
