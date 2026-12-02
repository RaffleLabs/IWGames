# Progress and morning handover

## Audit update (29 November, morning)

A full audit followed the overnight build: see **`AUDIT.md`**. In short:

- No way was found to make any game show or report a result other than the one it was given.
- 16 bugs were found and fixed, none affecting outcomes. The worst: a badly saved config, or a game chunk that
  failed to download, would crash the whole page.
- Unit tests went from 125 to 154 and browser tests from 232 to 248, including tests that read the pixels of
  the canvas games.
- **Correction to the table below:** the frame-rate figures there were measured on a faster machine. Re-measured
  on a slower one, the same code missed 45fps for two games. After the audit's fixes the games measure roughly
  42 to 60fps over repeated runs: around the budget, not safely above it. See "Frame rate" in `AUDIT.md`.
- The work is on `build/games-v1`, still unpushed.

## Summary

**All 8 games are built and meet the Definition of Done in the build sandbox.** Nothing has been pushed:
push access to RaffleLabs/IWGames was refused for the overnight session, so the branch `build/games-v1`
(6 commits) exists only in the session workspace and there is no pull request yet. That is the first thing to fix.

| Game                 | Rendering         | Skins                                     | Logic tests | Browser tests | 4× CPU fps | Fast 3G load |
| -------------------- | ----------------- | ----------------------------------------- | ----------- | ------------- | ---------- | ------------ |
| Scratch Card         | DOM + canvas foil | Silver Foil, Golden Ticket                | pass        | pass          | 57         | 0.65 s       |
| Spin the Wheel       | SVG + CSS         | Carnival Lights, Sunburst                 | pass        | pass          | 52         | 0.65 s       |
| Gems                 | DOM + CSS 3D      | Crystal Cave, Sunken Treasure             | pass        | pass          | 56         | 0.64 s       |
| Slots (3 or 5 reels) | PixiJS 8          | Classic Fruit, Treasure Cove, Neon Arcade | pass        | pass          | 52         | 1.37 s       |
| Plinko               | PixiJS 8          | Arcade Drop, Sweet Drop                   | pass        | pass          | 49         | 1.40 s       |
| Bingo                | DOM + CSS         | Classic Hall, Neon Night                  | pass        | pass          | 56         | 0.65 s       |
| Piñata               | PixiJS 8          | Fiesta Star, Rainbow Burst                | pass        | pass          | 51         | 1.36 s       |
| Whack-a-Mole         | PixiJS 8          | Garden Moles, Moon Critters               | pass        | pass          | 51         | 1.41 s       |
| Claw Machine         | DOM + SVG + CSS   | Arcade, Candy Shop                        | pass        | pass          | see below  | not measured |
| Hook a Duck          | DOM + SVG + CSS   | Fairground, Rainbow Ducks                 | pass        | pass          | see below  | not measured |
| Balloon Pop          | DOM + SVG + CSS   | Party, Brand Colours                      | pass        | pass          | see below  | not measured |

Budgets: 45fps at 4× CPU throttle, 1.5 s on Fast 3G. Screenshots of every game (start, win, loss; three brand
colours; light and dark; mobile and desktop) are in `docs/screenshots/`.

## How to run the playground

```bash
pnpm install
pnpm dev            # http://localhost:5173
```

The left panel picks the game, skin, brand colour, light/dark, ticket count, forced results (win at a tier, or
lose), mode (play, revealAll, replay, preview), frame (mobile/desktop), title screen, a mock engine with
latency, and the operator "customise" preview.

## Test and speed results (final run on the last commit)

| Check                                                       | Result                                                                       |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `pnpm typecheck`, `pnpm lint`                               | clean                                                                        |
| `pnpm test` (Vitest)                                        | 125 passed                                                                   |
| `pnpm e2e` (Playwright: iPhone, Android, desktop viewports) | 232 passed                                                                   |
| `pnpm perf` (frame rate and load time, one worker)          | 16 passed                                                                    |
| `pnpm size`                                                 | shared kit 34.0 KB of 40; games 2.7 to 3.5 KB each of 60; Pixi never bundled |

What the tests prove, per game:

- **Result accuracy:** 6,000 random results (1, 2, 4 and 9 prize tiers, every tier and loss) finish on exactly the
  result given; Slots also 5,000 each for 3 and 5 reels. In the browser: every tier and a loss in reveal-all,
  three tickets in play mode, and the picture on the stage is checked against the result (matched cells,
  completed line, the segment under the pointer, the reels, the slot, what fell out, the sign).
- **Near-miss:** 6,000 losing layouts per game pass the game's filter and independent assertions.
- **Replays identical:** same ticket, same plan (layout, path, timings), byte for byte.
- **Input cannot change the outcome:** no taps (idle auto-reveal), 70 fast random taps, tapping every tile, mole
  and button, and playing versus not playing the same ticket.
- **Also:** every mode, keyboard only, reduced motion, axe with zero serious violations (title, ready, win,
  loss, summary; light and dark), page frozen mid-reveal, rotation, network failure with retry, 320px wide
  with 44px targets, server rendering in Node, visual regression baseline.

## Honest limits of those results

- **Frame rate was measured with software WebGL** (no GPU here), CPU throttled 4×, device scale factor 2. The
  Pixi games reach 45fps there partly by lowering their internal resolution when frames run slow (adaptive
  quality). They have not been run on a physical mid-range phone.
- **CI has never run**, because nothing could be pushed. The workflow is in `.github/workflows/ci.yml`. The
  visual baselines were made on the build machine and will need regenerating once on the runner
  (`pnpm e2e --update-snapshots`).
- **Playwright used the sandbox's installed Chrome** (`PW_CHROME`), because Playwright's own browser download
  was blocked.
- **Sounds are placeholders** synthesised in code. They were not listened to (headless run).
- **Competitor research was not done.** The RaffleX videos and CompEngine's Game Studio were not opened; the
  games were designed from the brief's description alone, so nothing can have been copied, and nothing has
  been compared side by side either.
- **Game feel** was judged from screenshots, not from playing with a finger. Expect to want tuning.

## Decisions to review (full list in `DECISIONS.md`)

1. Near-miss rules are strict for the top prize and looser for lower tiers (decision 15).
2. "Plinko" and "Whack-a-Mole" are other companies' trademarks; renaming is one string each (decision 19).
3. In Verity, fetching the result is the reveal, so `markRevealed` is only "animation watched" (decision 2).
4. Operator prize images are used in Scratch Card, Gems, the wheel and win cards, not inside the Pixi games (18).
5. No Motion library; CSS, SVG and canvas instead, to stay inside the kit budget (decision 5).
6. Gems: the gem belongs to the pick, not the tile (decision 16).
7. Idle auto-reveal at 3.5 s; an untouched result card moves on after 6 s (decision 8).

## What is needed to plug the games into the platform

See `docs/INTEGRATION.md`. In short:

1. Give this session (or a new one) push access, push `build/games-v1`, open the pull request, let CI run.
2. Add the package to the platform and write the real engine adapter (about 20 lines) over two endpoints:
   play (`Verity::play` / `playGroup`) and a read-only replay (`InstantWins::present`).
3. Store `gameConfigSchema` per competition and wire `GamePreview` into the operator dashboard.
4. Licensed sound pack through the manifest; a `soundManifest` prop on the host is still to add.

## Restyle to the mockups (29 November)

All eight games and the shared screen were restyled to match the approved mockups, using the supplied
artwork (30 symbols, 14 characters, 4 textures). See `DECISIONS.md` items 33 to 40. Slots, Plinko and
Whack-a-Mole are now shown as Prize Machine, Peg Drop and Mole Madness (ids unchanged). The platform must
serve `dist/iw-games/` at `/iw-games/` (or set `assetBase`).

## Screens around the games (30 November)

"Reveal all" now ends in an animated list that uncovers each ticket one by one (`src/kit/Summary.tsx`);
result card, title screen and ticket-to-ticket transition were polished. See `DECISIONS.md` items 41 to 44.
The shared kit is now 38 KB of its 40 KB budget, so the next kit feature needs to make room first.

## Interaction pass (30 November)

All eight games were made more hands-on: stop-per-reel and a lever on Prize Machine, a gem tray and
shattering tiles on Gems, a wheel that can be turned by hand, a ball that can be carried on Peg Drop,
tap-to-stamp Bingo, a swinging stick on Piñata, a mallet on Mole Madness, a scratching coin on Scratch Card.
See `DECISIONS.md` items 45 to 47 and `e2e/interaction.spec.ts`.

## After phone testing (30 November)

Names back to Slots, Plinko and Whack-a-Mole; a win / no-win stamp; Slots redrawn as a real machine;
Whack-a-Mole hammer, auto-start and a CSS bug fixed; smoother scratching; a calmer reveal-all list. See
`DECISIONS.md` items 48 to 54. Still behind the competitors Liam recorded: they use full illustrated
background scenes per game, which need new artwork.

## Three more games (1 December)

Claw Machine, Hook a Duck and Balloon Pop, all drawn in code (no new picture files) and all DOM games, so
none of them loads Pixi. See `DECISIONS.md` items 66 to 70.

Checks on 1 December: 190 logic tests pass. Browser tests: the full run (390 tests on iPhone, Android and
desktop profiles) had 362 pass and 6 fail. Two were real faults in the new games and are fixed (the claw
could not be started from the keyboard on the first key; two replays of Hook a Duck differed by a fraction
of a pixel). One was a test that plays every game inside a 60-second limit; with eleven games it now has
120 seconds, the same as its neighbours, and checks exactly what it did before. Three were the wheel,
Plinko and Bingo accessibility tests timing out while other work was using the machine; they pass when run
one at a time. After the fixes every test for the three new games passes on all three profiles (93 tests),
and the six failures pass when re-run. The full run was not repeated after the fixes.

Frame rate at 4x CPU slowdown, 1 December: Claw Machine 58 to 60, Hook a Duck 58 to 60, Balloon Pop 46 to 51.
The test machine was slow that day: in the same runs Scratch Card read 40, Gems 42 to 47 and Bingo 42 to 43
(they read 56 to 57 on 30 November), so the 45fps check should be repeated on a quiet machine. Fast 3G load
time was not measured for the new games.

## Playing-experience pass (1 December, evening)

A review of every game from captured frames (win and loss, phone size), then a rework: see `DECISIONS.md`
items 71 to 77. `scripts/filmstrip.mjs` plays a ticket and saves frames through the reveal; it is how the
review was done. `docs/ART-PROMPTS-ROUND-2.md` lists the artwork that would lift the games further
(backgrounds, and pictures for Claw Machine, Hook a Duck and Balloon Pop).

Checks: 190 logic tests pass. Full browser run after the rework: 366 passed, 2 failed, both fixed and
re-run (a backdrop pattern showed through the middle of the Piñata canvas; the Claw Machine was too narrow
on a 1920x1080 screen). Frame rate at 4x CPU slowdown after the rework, three runs: Piñata 47 to 49,
Slots 50 to 61, Plinko 50 to 58, Whack-a-Mole 54 to 55; one earlier run of all games read 46 to 60. The full
browser run was not repeated after the last small fixes; the phone-profile game, pixel and interaction
tests were.

## Per-game polish (2 December)

See `DECISIONS.md` items 78 to 82. Reading the code before changing it showed most of the motion asked for
in the review was already there (shards, flights, peg flashes, ticking pointer); the stills had hidden it.

Checks: 190 logic tests pass. Full browser run with the polish in place: 368 of 368 passed. The plaques
were added after that run; the tests for the games they touch were re-run on phone and desktop profiles
(104 passed) after fixing one real fault they found (a long prize name widened the plaque and pushed the
Next button off a 320px screen). Frame rate could not be judged: on 2 December the test machine read 40 to
50 for the previous commit and for this one alike, so the 45fps check needs repeating on a quiet machine.

## Known issues and what's next

- No error boundary around a game chunk that fails to load (a remount retries; there is no "Try again" button).
- Bingo does not announce each called number to screen readers (only the final result is announced).
- Scratch Card: a tap or an assistive-technology click does not open a panel; scratching, the keyboard and
  "Scratch all" do.
- The gold win ring is faint on light themes (the tick and the words still mark the win).
- Wheel and Plinko labels are short: long prize names are cut ("Apple iPho…") or left to the symbol.
- With many prize tiers (10+) the wheel and Plinko board get crowded; not checked on screen.
- If the character pictures fail to load, Mole Madness and Piñata show an empty scene (the result card and
  the screen-reader text still give the result). There is no code-drawn fallback for characters.
- The illustrated art is AI-generated; ownership and likeness check still to do (`ASSETS.md`).
- Tests still missing: hydration of a server-rendered page, long operator text at 320px, the theme prop
  changing mid-game in a browser, 10+ tiers on screen.
- Claw Machine, Hook a Duck and Balloon Pop are drawn in code: the ducks, capsules, claw and balloons would
  look better as illustrated art in the style of the other games.
- Not built: Domino Run (RaffleX's newest), more skins, background music beyond a simple loop.

## For a new session

Read `CLAUDE.md`, then this file. Everything is committed on `build/games-v1`. Run `pnpm check` (set `PW_CHROME`
if Playwright cannot download a browser). To add a game, copy the shape of `packages/iw-games/src/games/scratch`,
add it to `src/registry.ts` and `test/defs.ts`, and give it a near-miss test.
