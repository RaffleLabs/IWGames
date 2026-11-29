// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockAdapter } from '../src/kit/adapter';
import type { Outcome, TicketResult } from '../src/kit/contract';
import { LOSE, win } from '../src/kit/contract';
import { createGame } from '../src/kit/GameHost';
import type { GameDefinition, StageProps } from '../src/kit/game';
import { IDLE_MS, useSteps } from '../src/kit/steps';
import { makeTiers } from './helpers';

type FakePlan = { shows: Outcome; steps: number };
let mounts = 0;
function FakeStage({ plan, interactive, pace, onStart, onDone }: StageProps<FakePlan>) {
  const steps = useSteps({
    total: plan.steps,
    interactive,
    pace,
    autoGap: () => 300,
    settle: 400,
    onStart,
    onDone,
  });
  return (
    <button
      data-testid="tap"
      data-step={steps.step}
      data-mount={mounts}
      onClick={() => interactive && steps.advance()}
    >
      tap
    </button>
  );
}
const def: GameDefinition<FakePlan> = {
  id: 'scratch',
  name: 'Fake',
  hint: 'Tap',
  aspect: 1,
  mascot: 'star',
  skins: [{ id: 'a', name: 'A', symbols: ['star'], decoys: [], look: {} }],
  plan: ({ result }) => ({ shows: result.outcome, steps: 3 }),
  read: (plan) => plan.shows,
  Stage: FakeStage,
};
const Game = createGame(def);
const tiers = makeTiers(3);
const results: TicketResult[] = [
  { ticketId: 'a', ticketNumber: 11, outcome: win('tier-2') },
  { ticketId: 'b', ticketNumber: 12, outcome: LOSE },
  { ticketId: 'c', ticketNumber: 13, outcome: win('tier-1') },
];
const config = { game: 'scratch', titleScreen: false } as const;

function setup(extra: Record<string, unknown> = {}) {
  const calls = { start: [] as string[], complete: [] as [string, Outcome][], all: [] as number[] };
  const view = render(
    <Game
      results={results}
      tiers={tiers}
      config={config}
      onRevealStart={(id) => calls.start.push(id)}
      onRevealComplete={(id, o) => calls.complete.push([id, o])}
      onAllComplete={(r) => calls.all.push(r.length)}
      {...extra}
    />,
  );
  const root = () => view.container.querySelector('.iw-root') as HTMLElement;
  // Advance in small slices: each timer's state update must render before the next timer is set.
  const tick = (ms: number) => {
    for (let t = 0; t < ms; t += 50) act(() => void vi.advanceTimersByTime(Math.min(50, ms - t)));
  };
  const tap = (n = 1) => {
    for (let i = 0; i < n; i++) act(() => void fireEvent.click(view.getByTestId('tap')));
  };
  return { ...view, calls, root, tick, tap };
}

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = ((q: string) => ({
    matches: false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as never;
  mounts++;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('GameHost', () => {
  it('reveals each ticket once, in order, with the displayed outcome, then a summary', () => {
    const g = setup();
    expect(g.root().dataset.iwState).toBe('ready');
    expect(g.root().dataset.iwOutcome).toBeUndefined();
    g.tap();
    expect(g.root().dataset.iwState).toBe('revealing');
    g.tap(2);
    g.tick(400);
    expect(g.root().dataset.iwState).toBe('revealed');
    expect(g.root().dataset.iwOutcome).toBe('win:tier-2');
    expect(g.container.querySelector('[data-iw-total]')!.textContent).toContain('£10');
    act(() => void fireEvent.click(g.container.querySelector('[data-iw-next]')!));
    g.tap(3);
    g.tick(400);
    expect(g.root().dataset.iwOutcome).toBe('lose');
    act(() => void fireEvent.click(g.container.querySelector('[data-iw-next]')!));
    g.tap(3);
    g.tick(400);
    act(() => void fireEvent.click(g.container.querySelector('[data-iw-next]')!));
    expect(g.root().dataset.iwState).toBe('summary');
    expect(g.calls.start).toEqual(['a', 'b', 'c']);
    expect(g.calls.complete).toEqual([
      ['a', win('tier-2')],
      ['b', LOSE],
      ['c', win('tier-1')],
    ]);
    expect(g.calls.all).toEqual([3]);
    expect(g.container.querySelectorAll('.iw-list li')).toHaveLength(3);
    expect(g.container.querySelector('[data-iw-live]')!.textContent).toMatch(/All tickets revealed/);
  });

  it('rapid repeated taps cannot skip a step, double-count a ticket or skip a ticket', () => {
    const g = setup();
    g.tap(40);
    g.tick(400);
    expect(g.calls.complete).toHaveLength(1);
    const next = g.container.querySelector('[data-iw-next]')!;
    act(() => {
      fireEvent.click(next);
      fireEvent.click(next);
      fireEvent.click(next);
    });
    expect(g.container.querySelector('[data-iw-progress]')!.textContent).toMatch(/2\s*\/ 3/);
    expect(g.root().dataset.iwState).toBe('ready');
    expect(g.calls.complete).toHaveLength(1);
  });

  it('finishes the reveal by itself when the player does nothing', () => {
    const g = setup();
    g.tick(IDLE_MS - 100);
    expect(g.root().dataset.iwState).toBe('ready');
    g.tick(100 + 300 * 3 + 400 + 50);
    expect(g.root().dataset.iwState).toBe('revealed');
    expect(g.root().dataset.iwOutcome).toBe('win:tier-2');
    // ...and, left alone, walks through every ticket to the summary.
    g.tick(60_000);
    expect(g.root().dataset.iwState).toBe('summary');
    expect(g.calls.complete.map((c) => c[0])).toEqual(['a', 'b', 'c']);
    expect(g.calls.all).toEqual([3]);
  });

  it('"Reveal all" reports every remaining ticket exactly once and marks them revealed', async () => {
    const adapter = createMockAdapter({ tiers });
    const g = setup({ adapter });
    g.tap();
    act(() => void fireEvent.click(g.container.querySelector('[data-iw-reveal-all]')!));
    expect(g.root().dataset.iwPace).toBe('quick');
    g.tick(1000);
    expect(g.root().dataset.iwState).toBe('summary');
    expect(g.calls.complete).toEqual([
      ['a', win('tier-2')],
      ['b', LOSE],
      ['c', win('tier-1')],
    ]);
    expect(g.calls.start).toEqual(['a', 'b', 'c']);
    expect(g.calls.all).toEqual([3]);
    await act(async () => void (await Promise.resolve()));
    expect(adapter.revealed).toEqual(['a', 'b', 'c']);
  });

  it('"Reveal all" from a result screen resolves the rest; operators can switch it off', () => {
    const g = setup();
    g.tap(3);
    g.tick(400);
    act(() => void fireEvent.click(g.container.querySelector('[data-iw-reveal-all]')!));
    expect(g.root().dataset.iwState).toBe('summary');
    expect(g.calls.complete.map((c) => c[0])).toEqual(['a', 'b', 'c']);
    cleanup();
    const off = setup({ config: { ...config, revealAll: false } });
    expect(off.container.querySelector('[data-iw-reveal-all]')).toBeNull();
  });

  it('revealAll mode plays quickly to the summary; replay never marks tickets revealed', async () => {
    const adapter = createMockAdapter({ tiers });
    const g = setup({ mode: 'revealAll', adapter });
    g.tick(1500);
    expect(g.root().dataset.iwState).toBe('summary');
    await act(async () => void (await Promise.resolve()));
    expect(adapter.revealed).toEqual(['a', 'b', 'c']);
    cleanup();
    const adapter2 = createMockAdapter({ tiers });
    const r = setup({ mode: 'replay', adapter: adapter2 });
    r.tick(60_000);
    expect(r.root().dataset.iwState).toBe('summary');
    expect(r.calls.complete.map((c) => c[0])).toEqual(['a', 'b', 'c']);
    expect(adapter2.revealed).toEqual([]);
    expect(adapter2.calls).toBe(0);
  });

  it('preview loops without ever calling the engine', () => {
    const adapter = createMockAdapter({ tiers });
    const g = setup({ mode: 'preview', adapter });
    g.tick(120_000);
    expect(adapter.calls).toBe(0);
    expect(adapter.revealed).toEqual([]);
    expect(g.calls.all.length).toBeGreaterThan(1);
  });

  it('fetches results before the game can start, and offers a retry when that fails', async () => {
    const adapter = createMockAdapter({ tiers, failFirst: 1, forced: { a: win('tier-3') } });
    const g = setup({ results: undefined, adapter, ticketIds: ['a', 'b'] });
    expect(g.root().dataset.iwState).toBe('loading');
    expect(g.queryByTestId('tap')).toBeNull();
    await act(async () => void (await vi.advanceTimersByTimeAsync(10)));
    expect(g.root().dataset.iwState).toBe('error');
    expect(g.queryByTestId('tap')).toBeNull();
    await act(async () => {
      fireEvent.click(g.getByText('Try again'));
      await vi.advanceTimersByTimeAsync(10);
    });
    expect(g.root().dataset.iwState).toBe('ready');
    g.tap(3);
    g.tick(400);
    expect(g.root().dataset.iwOutcome).toBe('win:tier-3');
  });

  it('refuses results for an unknown prize tier rather than showing a guess', () => {
    const g = setup({ results: [{ ticketId: 'z', ticketNumber: 1, outcome: win('ghost') }] });
    expect(g.root().dataset.iwState).toBe('error');
    expect(g.queryByTestId('tap')).toBeNull();
  });

  it('shows a title screen that can be skipped, and remembers the sound choice', () => {
    const g = setup({ config: { ...config, titleScreen: true } });
    expect(g.root().dataset.iwState).toBe('title');
    act(() => void fireEvent.click(g.container.querySelector('[data-iw-title]')!));
    expect(g.root().dataset.iwState).toBe('ready');
    const toggle = g.container.querySelector('[data-iw-sound]')!;
    expect(toggle.getAttribute('data-iw-sound')).toBe('on');
    act(() => void fireEvent.click(toggle));
    expect(toggle.getAttribute('data-iw-sound')).toBe('off');
    expect(localStorage.getItem('iw-games:muted')).toBe('1');
    cleanup();
    const again = setup();
    expect(again.container.querySelector('[data-iw-sound]')!.getAttribute('data-iw-sound')).toBe('off');
    localStorage.clear();
  });

  it('announces the result in a live region and marks wins with words, not just colour', () => {
    const g = setup();
    g.tap(3);
    g.tick(400);
    const live = g.container.querySelector('[data-iw-live]')!;
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.textContent).toMatch(/Ticket 11: You won! Prize 2/);
    expect(g.container.querySelector('[data-iw-result]')!.textContent).toMatch(/You won!/);
  });
});
