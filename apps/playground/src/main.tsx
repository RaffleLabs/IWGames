import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createMockAdapter, GAME_IDS, GamePreview, GAMES, InstantWinGame } from '@rafflelabs/iw-games';
import type { GameConfigInput, GameId, Mode, Outcome, PrizeTier, TicketResult } from '@rafflelabs/iw-games';

const BASE_TIERS: PrizeTier[] = [
  { id: 't1', name: '£1,000 Cash', valueLabel: '£1,000', rank: 1, valuePence: 100000 },
  { id: 't2', name: '£50 Site Credit', valueLabel: '£50', rank: 2, valuePence: 5000 },
  { id: 't3', name: '£5 Site Credit', valueLabel: '£5', rank: 3, valuePence: 500 },
  { id: 't4', name: 'Free Ticket', rank: 4, valuePence: 0 },
];

type Settings = {
  game: GameId;
  skin: string;
  color: string;
  dark: boolean;
  tickets: number;
  force: string;
  mode: Mode;
  frame: 'mobile' | 'desktop' | 'full';
  title: boolean;
  bare: boolean;
  seed: string;
  adapter: boolean;
  fail: number;
  reels: 3 | 5;
  customise: boolean;
  revealAll: boolean;
};

const q = new URLSearchParams(location.search);
// ?tiers=N gives N prize tiers (t1..tN); ?long=1 gives them long names. For edge-case testing.
const LONG = [
  'Apple iPhone 17 Pro Max 1TB Desert Titanium',
  'Two Weeks All-Inclusive In The Maldives',
  '£100 Site Credit For Your Next Competition Entry',
];
const TIERS: PrizeTier[] = Array.from(
  { length: Math.max(1, Math.min(20, Number(q.get('tiers') ?? 4))) },
  (_, i) => {
    const t = BASE_TIERS[i] ?? {
      id: `t${i + 1}`,
      name: `Prize ${i + 1}`,
      valueLabel: `£${20 - i}`,
      rank: i + 1,
      valuePence: (20 - i) * 100,
    };
    return q.get('long') === '1' ? { ...t, name: LONG[i % LONG.length]!, valueLabel: undefined } : t;
  },
);
const initial: Settings = {
  game: (GAME_IDS as readonly string[]).includes(q.get('game') ?? '') ? (q.get('game') as GameId) : 'scratch',
  skin: q.get('skin') ?? '',
  color: '#' + (q.get('color') ?? '6d28d9').replace('#', ''),
  dark: q.get('dark') !== '0',
  tickets: Math.max(1, Math.min(50, Number(q.get('tickets') ?? 3))),
  force: q.get('force') ?? 'random',
  mode: (q.get('mode') as Mode) ?? 'play',
  frame: (q.get('frame') as Settings['frame']) ?? 'mobile',
  title: q.get('title') === '1',
  bare: q.get('bare') === '1',
  seed: q.get('seed') ?? 'demo',
  adapter: q.get('adapter') === '1',
  fail: Number(q.get('fail') ?? 0),
  reels: q.get('reels') === '5' ? 5 : 3,
  customise: q.get('customise') === '1',
  revealAll: q.get('revealAll') !== '0',
};

/** `lose`, `win:t2`, `random`, or a comma list applied in turn: `win:t1,lose`. */
function parseForce(force: string, i: number): Outcome | undefined {
  const parts = force.split(',').map((p) => p.trim());
  const p = parts[i % parts.length]!;
  if (p === 'lose') return { kind: 'lose' };
  if (p.startsWith('win:') && TIERS.some((t) => t.id === p.slice(4)))
    return { kind: 'win', prizeTierId: p.slice(4) };
  return undefined;
}

type Log = {
  starts: string[];
  completes: { id: string; outcome: string }[];
  all: number;
  revealed: string[];
};
declare global {
  interface Window {
    __iw: Log;
  }
}
window.__iw = { starts: [], completes: [], all: 0, revealed: [] };

function useResults(s: Settings) {
  return useMemo(() => {
    const ids = Array.from({ length: s.tickets }, (_, i) => `${s.seed}-${1000 + i}`);
    const forced: Record<string, Outcome> = {};
    ids.forEach((id, i) => {
      const o = parseForce(s.force, i);
      if (o) forced[id] = o;
    });
    const adapter = createMockAdapter({
      tiers: TIERS,
      forced,
      winRate: 0.4,
      latencyMs: s.adapter ? 400 : 0,
      failFirst: s.fail,
    });
    return { ids, adapter };
  }, [s.tickets, s.seed, s.force, s.adapter, s.fail]);
}

function Game({ s, run }: { s: Settings; run: number }) {
  const { ids, adapter } = useResults(s);
  const [results, setResults] = useState<TicketResult[] | null>(null);
  useEffect(() => {
    setResults(null);
    if (!s.adapter) void adapter.getResults(ids).then(setResults);
  }, [adapter, ids, s.adapter]);
  const config: GameConfigInput = {
    game: s.game,
    skin: s.skin || undefined,
    brandColor: s.color,
    colorMode: s.dark ? 'dark' : 'light',
    titleScreen: s.title,
    reels: s.reels,
    revealAll: s.revealAll,
  };
  if (s.customise) return <GamePreview Game={InstantWinGame} config={config} tiers={TIERS} />;
  if (!s.adapter && !results) return null;
  return (
    <InstantWinGame
      key={run}
      {...(s.adapter ? { adapter, ticketIds: ids } : { results: results! })}
      tiers={TIERS}
      config={config}
      mode={s.mode}
      onRevealStart={(id) => window.__iw.starts.push(id)}
      onRevealComplete={(id, o) => {
        window.__iw.completes.push({ id, outcome: o.kind === 'win' ? `win:${o.prizeTierId}` : 'lose' });
        window.__iw.revealed = adapter.revealed.slice();
      }}
      onAllComplete={() => window.__iw.all++}
    />
  );
}

const FRAMES = {
  mobile: { width: 375, height: 667 },
  desktop: { width: 900, height: 600 },
  full: { width: '100%', height: '100%' },
} as const;

function App() {
  const [s, setS] = useState(initial);
  const [run, setRun] = useState(0);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => {
    setS((prev) => ({ ...prev, [k]: v }));
    setRun((r) => r + 1);
  };
  useEffect(() => {
    const p = new URLSearchParams();
    p.set('game', s.game);
    if (s.skin) p.set('skin', s.skin);
    p.set('color', s.color.replace('#', ''));
    p.set('dark', s.dark ? '1' : '0');
    p.set('tickets', String(s.tickets));
    p.set('force', s.force);
    p.set('mode', s.mode);
    p.set('frame', s.frame);
    p.set('title', s.title ? '1' : '0');
    p.set('seed', s.seed);
    if (s.adapter) p.set('adapter', '1');
    if (s.reels === 5) p.set('reels', '5');
    if (s.customise) p.set('customise', '1');
    if (s.bare) p.set('bare', '1');
    for (const k of ['tiers', 'long']) if (q.get(k)) p.set(k, q.get(k)!);
    history.replaceState(null, '', '?' + p.toString());
  }, [s]);

  if (s.bare) {
    return (
      <div style={{ position: 'fixed', inset: 0 }}>
        <Game s={s} run={run} />
      </div>
    );
  }
  const entry = GAMES[s.game];
  const field = { display: 'grid', gap: 4, fontSize: 13, fontWeight: 700 } as const;
  const input = {
    minHeight: 36,
    borderRadius: 8,
    border: '1px solid #555',
    background: '#1c1c26',
    color: 'inherit',
    padding: '0 8px',
    font: 'inherit',
  } as const;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 280px) 1fr', height: '100%' }}>
      <aside
        style={{
          padding: 16,
          display: 'grid',
          gap: 12,
          alignContent: 'start',
          overflow: 'auto',
          borderRight: '1px solid #333',
        }}
      >
        <h1 style={{ margin: 0, fontSize: 18 }}>Instant-win playground</h1>
        <label style={field}>
          Game
          <select
            style={input}
            value={s.game}
            onChange={(e) => (set('skin', ''), set('game', e.target.value as GameId))}
          >
            {GAME_IDS.filter((id) => GAMES[id]).map((id) => (
              <option key={id} value={id}>
                {GAMES[id]!.name}
              </option>
            ))}
          </select>
        </label>
        <label style={field}>
          Skin
          <select
            style={input}
            value={s.skin || entry?.skins[0]?.id}
            onChange={(e) => set('skin', e.target.value)}
          >
            {entry?.skins.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        </label>
        <label style={field}>
          Brand colour
          <input
            style={{ ...input, padding: 2 }}
            type="color"
            value={s.color}
            onChange={(e) => set('color', e.target.value)}
          />
        </label>
        <label style={{ ...field, gridAutoFlow: 'column', justifyContent: 'start', alignItems: 'center' }}>
          <input type="checkbox" checked={s.dark} onChange={(e) => set('dark', e.target.checked)} /> Dark mode
        </label>
        <label style={field}>
          Tickets
          <input
            style={input}
            type="number"
            min={1}
            max={50}
            value={s.tickets}
            onChange={(e) => set('tickets', Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
          />
        </label>
        <label style={field}>
          Forced results
          <select style={input} value={s.force} onChange={(e) => set('force', e.target.value)}>
            <option value="random">Random</option>
            <option value="lose">All lose</option>
            {TIERS.map((t) => (
              <option key={t.id} value={`win:${t.id}`}>
                All win: {t.name}
              </option>
            ))}
            <option value="win:t1,lose">Top prize, then lose</option>
            <option value="lose,win:t3,win:t2,win:t1">Lose, then each tier</option>
          </select>
        </label>
        <label style={field}>
          Mode
          <select style={input} value={s.mode} onChange={(e) => set('mode', e.target.value as Mode)}>
            {(['play', 'revealAll', 'replay', 'preview'] as const).map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label style={field}>
          Frame
          <select
            style={input}
            value={s.frame}
            onChange={(e) => set('frame', e.target.value as Settings['frame'])}
          >
            <option value="mobile">Mobile (375 × 667)</option>
            <option value="desktop">Desktop (900 × 600)</option>
            <option value="full">Fill</option>
          </select>
        </label>
        {s.game === 'slots' && (
          <label style={field}>
            Reels
            <select
              style={input}
              value={s.reels}
              onChange={(e) => set('reels', e.target.value === '5' ? 5 : 3)}
            >
              <option value={3}>3</option>
              <option value={5}>5</option>
            </select>
          </label>
        )}
        {(
          [
            ['title', 'Title screen'],
            ['revealAll', '"Reveal all" button'],
            ['adapter', 'Fetch through mock engine'],
            ['customise', 'Operator customise preview'],
          ] as const
        ).map(([k, label]) => (
          <label
            key={k}
            style={{ ...field, gridAutoFlow: 'column', justifyContent: 'start', alignItems: 'center' }}
          >
            <input type="checkbox" checked={s[k]} onChange={(e) => set(k, e.target.checked)} /> {label}
          </label>
        ))}
        <button style={{ ...input, cursor: 'pointer', fontWeight: 800 }} onClick={() => setRun((r) => r + 1)}>
          Restart
        </button>
        <button
          style={{ ...input, cursor: 'pointer' }}
          onClick={() => (set('seed', 's' + Date.now().toString(36)), undefined)}
        >
          New tickets
        </button>
      </aside>
      <main style={{ display: 'grid', placeItems: 'center', padding: 16, overflow: 'auto' }}>
        {s.customise ? (
          <Game s={s} run={run} />
        ) : (
          <div
            style={{
              ...FRAMES[s.frame],
              borderRadius: 24,
              overflow: 'hidden',
              boxShadow: '0 30px 80px -30px #000',
            }}
          >
            <Game s={s} run={run} />
          </div>
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
