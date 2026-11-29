import { useEffect } from 'react';
import type { StageProps } from '../../kit/game';
import { useSteps } from '../../kit/steps';
import { CALLS, completeLines, FREE, LINES, markedAfter } from './plan';
import type { BingoPlan } from './plan';

const css = /* css */ `
.iw-bingo{position:absolute;inset:0;display:grid;grid-template-rows:auto minmax(0,1fr);gap:3%}
.iw-bingo-top{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;min-height:68px}
.iw-bingo-ball{width:68px;height:68px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 32% 24%,rgba(255,255,255,.85),transparent 30%),radial-gradient(circle at 60% 75%,rgba(0,0,0,.28),transparent 60%),var(--ball);box-shadow:inset 0 -6px 0 rgba(0,0,0,.2),0 8px 14px -6px rgba(0,0,0,.7),0 0 20px -4px var(--iw-glow)}
.iw-bingo-ball b{width:60%;height:60%;border-radius:50%;display:grid;place-items:center;background:#fff;color:#14181c;font-weight:900;font-size:22px;font-variant-numeric:tabular-nums;box-shadow:inset 0 2px 3px rgba(0,0,0,.25)}
.iw-bingo-ball[data-n]{animation:iw-pop .4s cubic-bezier(.3,1.5,.5,1)}
.iw-bingo-history{display:flex;gap:6px;overflow:hidden;justify-content:flex-start}
.iw-bingo-history span{flex:none;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:900;color:#14181c;background:radial-gradient(circle at 50% 50%,#fff 0 52%,transparent 54%),radial-gradient(circle at 32% 24%,rgba(255,255,255,.7),transparent 34%),color-mix(in oklab,var(--ball) 70%,var(--iw-base));box-shadow:inset 0 -3px 0 rgba(0,0,0,.22)}
.iw-bingo-card{display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:auto repeat(5,1fr);gap:2.2%;padding:3.4%;aspect-ratio:.9;height:100%;max-width:100%;justify-self:center}
.iw-bingo-head{display:grid;place-items:center;font-weight:900;font-style:italic;font-size:clamp(15px,5.4cqmin,26px);color:var(--iw-on-highlight);background:linear-gradient(180deg,var(--iw-glow),var(--iw-highlight));padding:6% 0;box-shadow:inset 0 2px 0 rgba(255,255,255,.4)}
.iw-bingo-head:first-of-type{border-radius:12px 0 0 12px}
.iw-bingo-head:nth-of-type(5){border-radius:0 12px 12px 0}
.iw-bingo-card{column-gap:0}
.iw-bingo-cell{position:relative;display:grid;place-items:center;margin:0 4.5%;border-radius:var(--cell);background:var(--cell-bg);font-weight:900;font-size:clamp(13px,4.4cqmin,22px);font-variant-numeric:tabular-nums;color:var(--cell-ink);box-shadow:inset 0 -3px 0 rgba(0,0,0,.14),inset 0 2px 0 rgba(255,255,255,.35)}
.iw-bingo-cell[data-marked="1"]::before{content:"";position:absolute;inset:7%;border-radius:var(--daub);background:radial-gradient(circle at 34% 26%,rgba(255,255,255,.7),transparent 36%),var(--iw-highlight);animation:iw-pop .35s cubic-bezier(.3,1.5,.5,1) both;box-shadow:inset 0 -4px 0 rgba(0,0,0,.22),0 2px 6px rgba(0,0,0,.35)}
.iw-bingo-cell[data-marked="1"]{color:var(--iw-on-highlight)}
.iw-bingo-cell>span{position:relative}
.iw-bingo-cell[data-line="1"]::before{background:radial-gradient(circle at 34% 26%,rgba(255,255,255,.7),transparent 36%),var(--iw-gold);animation:iw-pulse .7s ease-in-out infinite}
.iw-bingo-cell[data-line="1"]{color:var(--iw-on-gold);outline:3px solid var(--iw-text);outline-offset:-3px}
.iw-bingo-free{font-size:.62em;letter-spacing:.04em}
.iw-bingo-call{min-width:96px}
`;

const letter = (n: number) => 'BINGO'[Math.floor((n - 1) / 15)]!;

export function BingoStage({ plan, skin, interactive, pace, sfx, onStart, onDone }: StageProps<BingoPlan>) {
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
        ['--cell-bg' as string]: skin.look.cellBg,
        ['--cell-ink' as string]: skin.look.cellInk,
      }}
    >
      <style href="iw-bingo" precedence="iw">
        {css}
      </style>
      <div className="iw-bingo-top">
        <div className="iw-bingo-ball" key={current ?? 'none'} data-n={current} aria-hidden="true">
          <b>{current ? current : '–'}</b>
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
        className="iw-bingo-card iw-panel"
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
            <span className={i === FREE ? 'iw-bingo-free' : undefined}>{i === FREE ? 'FREE' : n}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
