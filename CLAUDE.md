# RaffleLabs instant-win games

`@rafflelabs/iw-games`: a TypeScript React 19 package of instant-win games for the RaffleLabs platform
(Laravel 12 + Inertia 2 + React 19 + Tailwind 4, server-rendered storefronts). The platform imports this
package; results come from the Verity engine. Read `PROGRESS.md` first: it says what is done and what is next.

## Layout

```
packages/iw-games/src/kit      shared kit: contract, adapter, rng, theme, sound, GameHost, GamePreview, steps
packages/iw-games/src/art      fallback symbol art, drawn in code
packages/iw-games/public       illustrated art (WebP), served as static files at /iw-games/
packages/iw-games/src/games/*  one folder per game: skins.ts, plan.ts, Stage.tsx, index.ts
packages/iw-games/test         Vitest: kit, host behaviour, and the suite every game must pass
apps/playground                Vite app for development and for the Playwright tests
e2e                            Playwright tests (run against the built playground)
docs/games                     one page per game
```

## Commands

| Command                        | What it does                                                            |
| ------------------------------ | ----------------------------------------------------------------------- |
| `pnpm dev`                     | playground at http://localhost:5173                                     |
| `pnpm test`                    | Vitest (logic, 5,000+ results per game, near-miss, replay, SSR)         |
| `pnpm typecheck` / `pnpm lint` | TypeScript strict / ESLint + Prettier                                   |
| `pnpm size`                    | build the library and check the gzip budgets                            |
| `pnpm e2e`                     | Playwright (set `PW_CHROME=/path/to/chrome` to use an installed Chrome) |
| `pnpm check`                   | everything CI runs                                                      |

## How a game is built

Every game is a `GameDefinition`: `plan()` + `read()` + `Stage`.

- `plan(result, tiers, config, skin)` is pure. It turns the already-decided result into a cosmetic layout
  (symbols, path, timings). All randomness comes from `createRng(ticketId)`.
- `read(plan)` works out what the finished layout shows **from the layout alone**. The host reports that as
  the displayed outcome. Tests prove `read(plan(result)) === result` for 5,000+ results per game.
- `Stage` renders a plan. It is never given the result. Player input goes through `useSteps`, which can only
  move the reveal to its next step sooner; it cannot change what a step shows.
- `GameHost` does everything else: fetching, title screen, ticket progress, win total, sound toggle,
  "Reveal all", result card, celebration, summary, the aria-live announcement and `data-iw-*` attributes.

To add a skin, add an entry to the game's `skins.ts`. Nothing else changes.

## Rules that must never be broken

1. The outcome is decided before the game starts. No input (timing, choice, force, count, or none) changes it.
2. The game always ends on exactly the result it was given.
3. No near-misses. Losing layouts are generated at random and then filtered; each game exports its filter
   and tests run it over thousands of losses.
4. No skill implied. No scores. An idle player sees the reveal finish by itself after about 3.5 seconds.
5. Replays are identical: everything cosmetic is seeded from the ticket ID. No `Math.random`, no `Date.now`.
6. No casino imagery or wording (chips, tables, roulette, BET, GAMBLE, jackpot).
7. Server-render safe: nothing touches `window`, `document` or a canvas at import time. Pixi is imported
   dynamically inside effects only.
8. No copied art. Frames and controls are drawn in code from the brand colour; symbols, characters and
   textures are the pictures in `public/iw-games`. Record every asset and its source in `ASSETS.md`.

## Working rules

- Branch `build/games-v1`. Small commits, push after each working step. Never merge the pull request.
- Run the relevant tests after every meaningful change. Never weaken or skip a test to make it pass.
- Keep `PROGRESS.md` current. Record decisions in `DECISIONS.md` and assets in `ASSETS.md`.
- Budgets: each game chunk ≤ 60 KB gzip, shared kit ≤ 40 KB gzip, Pixi only for the games that use it.
