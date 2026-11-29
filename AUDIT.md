# Audit, 29 November 2026

A second pass over everything built overnight: every check re-run from clean, the logic fuzzed, deliberate bugs
planted to test the tests, edge cases tried in a real browser, and the code re-read. This file lists what was
found, what was fixed, what was not, and what I would do next.

## Verdict

**The part that must never be wrong is sound.** I could not make any game show or report a result other than
the one it was given, by fuzzing, by planting bugs, or by abusing it in the browser. The fairness rules
(outcome fixed before play, exact result shown, no near-miss on the top prize, no skill, identical replays)
hold everywhere I looked.

**The rest was less finished than last night's report made it sound.** The audit found 16 real bugs, none
affecting outcomes, several of which a player or operator would have hit: two ways to crash the whole page, an
unreadable wheel with long prize names, a result card growing over the game on small phones, and a one-frame
blank flash on the canvas games. All 16 are fixed. It also showed that last night's frame-rate pass was
partly luck: on today's (slower) machine the same code missed the 45fps budget in some runs.

## What was run

| Check                                                             | Result                                                                        |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Typecheck, lint, format                                           | clean                                                                         |
| Unit and logic tests (Vitest)                                     | 154 passed (was 125)                                                          |
| Browser tests (Playwright; iPhone, Android and desktop viewports) | see "Final run" at the end                                                    |
| Bundle budgets                                                    | shared kit 34.8 KB of 40; games about 3 KB each of 60                         |
| Load on Fast 3G (budget 1.5 s)                                    | 0.64 to 0.66 s for the four DOM games; 1.36 to 1.47 s for the four Pixi games |
| Frame rate at 4× CPU throttle (budget 45fps)                      | see "Frame rate" below: not reliably met                                      |

### Fuzzing (new, kept as `test/fuzz.test.ts`)

About 55,000 plans: every game and skin, 1 to 20 prize tiers, tied and gapped ranks, awkward tier ids, operator
symbol and image overrides, 3 and 5 reels, and odd ticket ids (empty-looking, emoji, 300 characters, newlines).
Every plan was made without error, showed exactly its result, held only finite numbers and finished in under
8 seconds. No failures.

### Mutation testing (planting bugs to test the tests)

I planted 33 deliberate bugs, one at a time, and ran the unit tests against each.

- **26 were caught** straight away. These included every bug that would change an outcome or allow a
  top-prize near-miss: a winner shown twice instead of three times, the wheel landing one segment late, an
  off-by-one Plinko path, the wrong payline row, an unseeded timing, a replay marking a ticket revealed, a
  skipped ticket, a weaker contrast rule.
- **7 survived.** In every case the planted bug sat behind a second guard, so behaviour did not change (for
  example the bingo generator and the bingo filter each enforce "at most 3 in a line" on their own). I added
  direct tests for each guard; 6 of the 7 are now caught and the last cannot be (the two guards are equivalent).

I also planted two bugs in the drawing code of the canvas games (slots drawing the wrong window, a mirrored
Plinko board). Last night's tests would have missed both, because they only read what the game reports. The new
pixel tests catch both.

## Bugs found and fixed

None of these changed an outcome. Ordered by how much they would have hurt.

| #   | Bug                                                                                                                                  | Effect                                                                                                                                       | Fix                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | A competition saved with a bad config (bad colour, empty title, unknown game) or bad tiers (none, duplicate ids) threw during render | The whole storefront page would crash, not just the game                                                                                     | Shows the game's error state instead                                                                         |
| 2   | A game's code chunk failing to download had no handler, and a retry could never work (browsers remember a failed import)             | Page crash on a flaky connection                                                                                                             | Message inside the game frame; "Try again" reloads the page (safe: the engine returns the same result again) |
| 3   | Wheel labels longer than about 9 characters ran under the hub, hiding their first letters                                            | "Apple iPhone…" read as "ple iPho…"                                                                                                          | Shortened with an ellipsis so the start always shows                                                         |
| 4   | Long prize names made the result card grow to 5 lines at 320px                                                                       | Card covered the bottom of the game                                                                                                          | Clamped to 2 lines (the full name is still announced and listed in the summary)                              |
| 5   | Changing render quality cleared the canvas for one frame                                                                             | A visible blank flash on Slots, Plinko, Piñata, Whack-a-Mole; it also made one test flaky                                                    | Redraw in the same frame                                                                                     |
| 6   | The adaptive quality rule halved resolution whenever frames were slow, whatever the cause                                            | On an iPhone in Low Power Mode (capped at 30fps) the canvas games would go permanently soft for no gain. Found by reasoning, not on a device | If reaching the lowest quality did not make frames faster, full quality is restored and left alone           |
| 7   | Pressing "Reveal all" while the wheel was spinning rewound it several turns in 0.15 s                                                | A violent backwards whip                                                                                                                     | The angle is fixed when the spin starts                                                                      |
| 8   | The wheel repainted the whole SVG on every frame of the spin                                                                         | 37 to 51fps under throttle                                                                                                                   | The disc is now its own element moved by the compositor: a steady 60                                         |
| 9   | With many prize tiers the Plinko slot labels overlapped into nonsense ("£1,", "£5(")                                                 | Unreadable board at 10 tiers                                                                                                                 | Above 11 slots the board shows symbols only                                                                  |
| 10  | A pen hovering over the scratch card scratched it                                                                                    | Panels opening without contact                                                                                                               | Only touch, or a pressed mouse/pen, scratches                                                                |
| 11  | Operator image addresses were not checked                                                                                            | `javascript:` or other schemes could be stored                                                                                               | Only http(s), site-relative and inline image addresses are accepted                                          |
| 12  | Buttons and pills relied on `color-mix()` with no fallback                                                                           | No button background on browsers older than early 2023                                                                                       | Plain-colour fallback first                                                                                  |
| 13  | The title screen put a heading inside a button                                                                                       | Invalid HTML; unpredictable for screen readers                                                                                               | Plain text elements                                                                                          |
| 14  | The operator preview vibrated the phone on every loop                                                                                | Annoying in the dashboard                                                                                                                    | No vibration in preview                                                                                      |
| 15  | Whack-a-Mole remembered every tap for the whole round                                                                                | Slow growth of per-frame work for a fast tapper                                                                                              | Keeps the last 40                                                                                            |
| 16  | Slots painted its cabinet as three stacked panels; the piñata rebuilt its rope and cracks every frame                                | Wasted work on weak devices                                                                                                                  | Nested rings with no overdraw; rope and cracks drawn once                                                    |

Two documentation errors were also corrected: a lint rule's comment claimed it enforced server-render safety (it
does not; the Node tests do), and Vite warned about `__dirname`.

## Test gaps closed

| Gap                                                 | New test                                                                                                              |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Nothing checked what the canvas games actually draw | `e2e/canvas.spec.ts`: reads the pixels of the reels, the ball's slot, what fell out of the piñata and the mole's sign |
| Server render followed by hydration was never tried | All 8 games and `InstantWinGame` hydrate with no mismatch                                                             |
| Real audio was never exercised                      | Chrome test: no audio before the first tap, sound after it, none after mute, one audio context                        |
| Only 1, 2, 4 and 9 tiers were tested                | Fuzz from 1 to 20; browser run with 1 and with 10                                                                     |
| Long prize names at 320px                           | Every game: card stays under the stage, at most 96px tall, nothing off-screen                                         |
| A chunk failing to load                             | Error, then recovery, for a DOM game and a Pixi game                                                                  |
| Guards that only had indirect tests                 | Step machine, bingo and slots filters, a misbehaving stage, bad setup, the quality rule                               |

## Frame rate: the honest picture

Last night all eight games measured 49 to 57fps and I reported the budget as met. Today the sandbox is on a
slower host, and **last night's unchanged code measured 40 to 54fps, failing the 45fps budget for two games.**
So that pass was not robust.

After today's fixes (items 5, 6, 8 and 16, plus a lighter confetti canvas), five back-to-back runs gave:

| Game           | Range over 5 runs (fps) | Runs below 45 |
| -------------- | ----------------------- | ------------- |
| Scratch Card   | 44 to 55                | 1             |
| Spin the Wheel | 60                      | 0             |
| Gems           | 48 to 53                | 0             |
| Slots          | 48 to 55                | 0             |
| Plinko         | 45 to 58                | 1 (44.96)     |
| Bingo          | 52 to 56                | 0             |
| Piñata         | 42 to 51                | 1             |
| Whack-a-Mole   | 44.5 to 50              | 2             |

Read this as "around the budget, with noise", not as a pass. Three things to know:

- These are **software-rendered** numbers on two shared CPU cores throttled 4×. There is no GPU here. They say
  little about a real phone in either direction.
- I changed the test to apply the throttle **before the page loads** rather than just before the tap. A slow
  phone is slow from the start, and the canvas games use the idle second to settle their quality. This is a
  fairer measurement, but it is a change to a test, so judge it yourself (`e2e/perf.spec.ts`).
- The test still fails a run at 44.9fps. I left it strict. In CI it will be flaky until it runs on steadier
  hardware or on real devices.

## Still not fixed

Known, judged not worth the risk of changing today, or yours to decide:

- **Win cards move on after 6 seconds.** Someone who has just won £1,000 gets 6 seconds before the next
  ticket starts. I would not auto-advance wins at all.
- **A failed `markRevealed` call is dropped silently**, with no retry. Harmless with Verity (play already marks
  the reveal), but wrong if you ever rely on it.
- **Bingo is silent for screen readers** until the result. Each called number should be announced.
- **Scratch Card ignores a plain tap** and clicks from assistive technology; only scratching, the keyboard and
  "Scratch all" open panels.
- **Gold on light themes is faint** (as low as 1.6:1). The tick and the words still mark the win.
- **Many tiers.** At 10+ tiers the wheel has 20+ thin segments and Plinko 21+ slots with pin-sized pegs; at 20
  tiers a Plinko drop takes nearly 7 seconds. They work, but look poor.
- **WebGL context loss** (a phone reclaiming GPU memory in the background) is left to Pixi. Untested.
- **The confetti canvas is sized once**, so rotating mid-celebration stretches it for a second or two.
- **Package types point at `src/`** while `files` ships only `dist/`. Fine inside the platform's workspace,
  wrong if the package is ever published to a registry.
- **Visual baselines** are tied to this machine's fonts and will fail on first CI run until regenerated.

## My opinion: what would make these better

In the order I would do them.

### 1. Put them in front of human hands before anything else

Nobody has played these. I judged them from still screenshots; I never heard the sounds, never felt the
scratch on a touchscreen, never watched a reel stop. Tests prove the games are correct. They cannot tell you
whether they are fun, and "best in the industry" is a claim about fun. An hour on a mid-range Android and an
iPhone (including Low Power Mode) will tell you more than everything in this file.

### 2. Be honest about where they stand against RaffleX and CompEngine

I never opened either competitor's games, so I cannot rank them. My guess, from the brief's description, is
that these would win on load speed, accessibility, provable fairness and theming from one brand colour, and
lose on art. Everything here is flat vector shapes drawn in code. It is clean and consistent, but it reads as a
well-made web widget, not a premium mobile game. Closing that gap is an art problem, not a code one:
illustrated symbols and characters, a real sound pack, and proper win animations. I would commission art for
two flagship games first (Slots and Scratch Card), because the skin system means new art drops in as files.

### 3. Decide whether PixiJS is earning its place

Pixi costs about 123 KB of download, a WebGL dependency, an adaptive-quality system and most of this audit's
performance work. With the current vector art it buys very little: all four Pixi games could be drawn on a
plain 2D canvas at a fraction of the size, and would load as fast as the other four. Pixi pays for itself only
if you go ahead with point 2 (sprite sheets, particles, shaders). So: either invest in art that needs it, or
drop it. Staying in between is the worst of both.

### 4. Make fairness something the player can see

"Replays that prove fairness" is the one thing the brief asks for that competitors do not have, and at the
moment it is invisible. Add a small "How this works" link on every game: your result was fixed when you
bought the ticket, here is the ticket reference, here is the Verity proof, watch it again. That is a
differentiator for operators and useful cover with advertising platforms.

### 5. Product changes I would make

- **Don't auto-advance a win** (above).
- **"Reveal all" should still stop on a big win.** Today 50 tickets collapse straight to a list. Play the
  best prize's reveal, then show the list.
- **Per-game tier limits.** Give each game a recommended maximum (say 6 for Plinko, 8 for the wheel) and have
  the dashboard warn the operator rather than letting the layout degrade.
- **Operator prize images inside the canvas games.** Today only Scratch Card, Gems and the wheel use them.
- **All wording in config.** Every string is hard-coded English ("Ticket", "Won", "Reveal all", hints). A
  `labels` option would let operators reword and would make other languages possible.
- **Rename Plinko and Whack-a-Mole** unless you have checked the trademarks. It is one string each.
- **Think about "Slots" and advertising.** The themes avoid casino imagery, but reels and a payline are the
  thing ad reviewers look for. I would keep Slots out of ad creative, or call it something like "Prize Reels".
- **Near-miss rule for lower tiers** (decision 15) is still open and is a compliance choice, not a technical one.

### 6. Engineering follow-ups

- **Get CI running.** It has never run, because the branch has never been pushed. Until it does, "all tests
  pass" means "passed on one sandbox".
- **An `onError` callback** so the platform can log when a game shows its error state (bad config, a failed
  chunk, a failed pre-flight check). Today those are silent.
- **A `soundManifest` prop**, so a licensed pack can be supplied without touching the package.
- **Run the speed tests on real devices** (BrowserStack or a device on the desk) and treat the sandbox numbers
  as a smoke test only.
- **Regenerate visual baselines inside a pinned Docker image**, so they match on every machine.
- **Emit type declarations** in the build if the package will ever leave the platform's workspace.

## A flaw in one of my own tests

The keyboard-only test failed for one or two games in each full run today (never when run alone). The fault
was in the test: after the result appeared it could go on pressing keys, and one of them pressed the result
card's button. The game was right and the test was wrong. It now stops the moment the result shows. It is worth
knowing because last night's "all passed" depended on a faster machine hiding that race.

## Final run

On the code as committed:

| Check                              | Result                                                                                                   |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Typecheck, lint, format            | clean                                                                                                    |
| Unit and logic tests               | 154 passed                                                                                               |
| Browser tests, all three viewports | 248 passed                                                                                               |
| Bundle budgets                     | met                                                                                                      |
| Speed tests (last run)             | 16 passed: 46 to 60fps, loads 0.65 to 1.45 s. Earlier runs today had one or two games dip to 42 to 45fps |
