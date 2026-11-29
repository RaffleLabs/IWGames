import { useEffect } from 'react';
import type { StageProps } from '../../kit/game';
import { tierSymbolMap } from '../../kit/game';
import { useSteps } from '../../kit/steps';
import { Sym } from '../../kit/Sym';
import { CALLS, completeLines, FREE, LINES, markedAfter } from './plan';
import type { BingoPlan } from './plan';

const css = /* css */ `
.iw-bingo{position:absolute;inset:0;display:grid;grid-template-rows:auto minmax(0,1fr);gap:3%}
.iw-bingo-top{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;min-height:64px}
.iw-bingo-ball{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:26px;color:var(--ball-ink);background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.75),transparent 34%),var(--ball);box-shadow:inset 0 -6px 0 rgba(0,0,0,.22),0 8px 14px -6px rgba(0,0,0,.6)}
.iw-bingo-ball[data-n]{animation:iw-pop .4s cubic-bezier(.3,1.5,.5,1)}
.iw-bingo-history{display:flex;gap:6px;overflow:hidden;justify-content:flex-start}
.iw-bingo-history span{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;background:var(--iw-surface2);color:var(--iw-text);border:1px solid var(--iw-line)}
.iw-bingo-card{display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:auto repeat(5,1fr);gap:2.4%;padding:3.4%;border-radius:6%;background:linear-gradient(160deg,var(--iw-surface),var(--iw-surface2));border:2px solid var(--iw-line);box-shadow:0 18px 40px -18px rgba(0,0,0,.6);aspect-ratio:.9;height:100%;max-width:100%;justify-self:center}
.iw-bingo-head{display:grid;place-items:center;font-weight:900;font-size:clamp(14px,5cqmin,24px);color:var(--iw-accent-text)}
.iw-bingo-cell{position:relative;display:grid;place-items:center;border-radius:var(--cell);background:var(--iw-base);font-weight:800;font-size:clamp(13px,4.4cqmin,22px);font-variant-numeric:tabular-nums;color:var(--iw-text);box-shadow:inset 0 2px 5px rgba(0,0,0,.3)}
.iw-bingo-cell[data-marked="1"]::before{content:"";position:absolute;inset:9%;border-radius:var(--daub);background:var(--iw-highlight);opacity:.92;animation:iw-pop .35s cubic-bezier(.3,1.5,.5,1) both;box-shadow:inset 0 -3px 0 rgba(0,0,0,.2)}
.iw-bingo-cell[data-marked="1"]{color:var(--iw-on-highlight)}
.iw-bingo-cell>span{position:relative}
.iw-bingo-cell[data-line="1"]::before{background:var(--iw-gold);animation:iw-pulse .7s ease-in-out infinite}
.iw-bingo-cell[data-line="1"]{color:var(--iw-on-gold);outline:3px solid var(--iw-text);outline-offset:-3px}
.iw-bingo-cell .iw-sym{position:relative;width:62%;height:62%}
.iw-bingo-call{min-width:88px}
`;

const letter = (n: number) => 'BINGO'[Math.floor((n - 1) / 15)]!;

export function BingoStage({
  plan,
  tiers,
  config,
  skin,
  interactive,
  pace,
  sfx,
  onStart,
  onDone,
}: StageProps<BingoPlan>) {
  const steps = useSteps({
    total: CALLS,
    interactive,
    pace,
    autoGap: (i) => plan.gaps[i] ?? 800,
    settle: plan.settle,
    onStart,
    onDone,
  });
  const called = plan.calls.slice(0, steps.step);
  const current = called[called.length - 1];
  const marked = markedAfter(plan.card, plan.calls, steps.step);
  const line = steps.step >= CALLS ? completeLines(marked)[0] : undefined;
  const lineCells = line === undefined ? [] : LINES[line]!;
  const freeSymbol = tierSymbolMap(tiers, skin, config).get(tiers[0]!.id)!;

  useEffect(() => {
    if (steps.step === 0) return;
    sfx(plan.card.includes(plan.calls[steps.step - 1]!) ? 'pop' : 'tick');
  }, [steps.step, plan, sfx]);

  return (
    <div
      className="iw-bingo"
      data-iw-bingo
      style={{
        ['--daub' as string]: skin.look.daub,
        ['--cell' as string]: skin.look.cell,
        ['--ball' as string]: skin.look.ball,
        ['--ball-ink' as string]: skin.look.ballInk,
      }}
    >
      <style href="iw-bingo" precedence="iw">
        {css}
      </style>
      <div className="iw-bingo-top">
        <div className="iw-bingo-ball" key={current ?? 'none'} data-n={current} aria-hidden="true">
          {current ? current : '–'}
        </div>
        <div className="iw-bingo-history" aria-hidden="true">
          {called
            .slice(0, -1)
            .reverse()
            .slice(0, 6)
            .map((n) => (
              <span key={n}>{n}</span>
            ))}
        </div>
        <button
          type="button"
          className="iw-btn iw-bingo-call"
          disabled={!interactive || steps.step >= CALLS}
          onClick={() => steps.advance()}
          data-iw-action="call"
        >
          {steps.step === 0 ? 'Start' : `Call ${Math.min(steps.step + 1, CALLS)}/${CALLS}`}
        </button>
      </div>
      <div
        className="iw-bingo-card"
        role="group"
        aria-label={`Bingo card. ${current ? `Last number called: ${letter(current)} ${current}.` : 'No numbers called yet.'}`}
      >
        {'BINGO'.split('').map((l) => (
          <div key={l} className="iw-bingo-head" aria-hidden="true">
            {l}
          </div>
        ))}
        {plan.card.map((n, i) => (
          <div
            key={i}
            className="iw-bingo-cell"
            role="img"
            data-cell={i}
            data-marked={marked[i] ? 1 : 0}
            data-line={lineCells.includes(i) ? 1 : 0}
            aria-label={i === FREE ? 'Free square, marked' : `${n}${marked[i] ? ', marked' : ''}`}
          >
            {i === FREE ? <Sym id={freeSymbol} hidden /> : <span>{n}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
