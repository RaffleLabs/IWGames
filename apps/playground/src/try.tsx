// A phone-friendly page for trying the games by hand: pick a game, a colour and a result, and play.
// It needs no query string, so it also works where the address cannot be changed.
import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createMockAdapter, GAME_IDS, GAMES, InstantWinGame } from '@rafflelabs/iw-games';
import type { GameId, Outcome, PrizeTier, TicketResult } from '@rafflelabs/iw-games';

const TIERS: PrizeTier[] = [
  { id: 't1', name: '£1,000 Cash', valueLabel: '£1,000', rank: 1, valuePence: 100000 },
  { id: 't2', name: '£50 Site Credit', valueLabel: '£50', rank: 2, valuePence: 5000 },
  { id: 't3', name: '£5 Site Credit', valueLabel: '£5', rank: 3, valuePence: 500 },
  { id: 't4', name: 'Free Ticket', rank: 4, valuePence: 0 },
];
const COLOURS = ['#8CE05F', '#FF3D7F', '#2563EB', '#FFC83D'];
const RESULTS = [
  ['mix', 'Mixed results'],
  ['lose', 'All lose'],
  ['win:t1', 'Win £1,000'],
  ['win:t2', 'Win £50'],
  ['win:t3', 'Win £5'],
  ['win:t4', 'Win free ticket'],
] as const;
/** The art sits beside this page, wherever the page is hosted. */
const assetBase = new URL('iw-games/', document.baseURI).href;

function App() {
  const [game, setGame] = useState<GameId>('scratch');
  const [skin, setSkin] = useState('');
  const [color, setColor] = useState(COLOURS[0]!);
  const [dark, setDark] = useState(true);
  const [force, setForce] = useState<string>('mix');
  const [run, setRun] = useState(1);
  const [results, setResults] = useState<TicketResult[] | null>(null);

  const ids = useMemo(() => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `try-${run}-${i}`), [run]);
  useEffect(() => {
    setResults(null);
    const forced: Record<string, Outcome> = {};
    if (force === 'lose') for (const id of ids) forced[id] = { kind: 'lose' };
    else if (force.startsWith('win:'))
      for (const id of ids) forced[id] = { kind: 'win', prizeTierId: force.slice(4) };
    let live = true;
    void createMockAdapter({ tiers: TIERS, forced, winRate: 0.5 })
      .getResults(ids)
      .then((r) => live && setResults(r));
    return () => {
      live = false;
    };
  }, [ids, force]);

  const entry = GAMES[game];
  const control = {
    height: 40,
    minWidth: 0,
    borderRadius: 10,
    border: '1px solid #3a3f45',
    background: '#1c2024',
    color: '#f1f1f6',
    padding: '0 8px',
    font: 'inherit',
    fontSize: 14,
    fontWeight: 700,
  } as const;
  return (
    <div
      style={{
        height: '100%',
        display: 'grid',
        gridTemplateRows: 'auto minmax(0,1fr)',
        gridTemplateColumns: 'minmax(0,1fr)',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr)',
          gap: 8,
          padding: 8,
          borderBottom: '1px solid #262b31',
          background: '#111418',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0,1.3fr) minmax(0,1fr) minmax(0,1.2fr)',
            gap: 8,
          }}
        >
          <select
            aria-label="Game"
            style={control}
            value={game}
            onChange={(e) => (setSkin(''), setGame(e.target.value as GameId), setRun((r) => r + 1))}
          >
            {GAME_IDS.filter((id) => GAMES[id]).map((id) => (
              <option key={id} value={id}>
                {GAMES[id]!.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Skin"
            style={control}
            value={skin || entry?.skins[0]?.id}
            onChange={(e) => (setSkin(e.target.value), setRun((r) => r + 1))}
          >
            {entry?.skins.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Result"
            style={control}
            value={force}
            onChange={(e) => (setForce(e.target.value), setRun((r) => r + 1))}
          >
            {RESULTS.map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {COLOURS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Brand colour ${c}`}
              aria-pressed={c === color}
              onClick={() => setColor(c)}
              style={{
                width: 32,
                height: 32,
                flex: 'none',
                borderRadius: '50%',
                background: c,
                border: c === color ? '3px solid #fff' : '3px solid transparent',
                cursor: 'pointer',
                padding: 0,
              }}
            />
          ))}
          <input
            aria-label="Any brand colour"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            style={{ ...control, width: 40, padding: 2, flex: 'none' }}
          />
          <button
            type="button"
            style={{ ...control, flex: 'none', cursor: 'pointer' }}
            onClick={() => setDark((d) => !d)}
          >
            {dark ? 'Dark' : 'Light'}
          </button>
          <button
            type="button"
            style={{
              ...control,
              flex: 1,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              background: '#f1f1f6',
              color: '#111418',
            }}
            onClick={() => setRun((r) => r + 1)}
          >
            New tickets
          </button>
        </div>
      </div>
      <div style={{ position: 'relative', minHeight: 0, display: 'grid', placeItems: 'center' }}>
        <div style={{ width: '100%', height: '100%', maxWidth: 480, position: 'relative' }}>
          {results && (
            <InstantWinGame
              key={`${run}-${game}-${skin}`}
              results={results}
              tiers={TIERS}
              config={{
                game,
                skin: skin || undefined,
                brandColor: color,
                colorMode: dark ? 'dark' : 'light',
                assetBase,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
