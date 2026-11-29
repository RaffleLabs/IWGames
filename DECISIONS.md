# Decisions made without you

Each entry is a choice made during the overnight build that you may want to reverse. Newest last.

1. **Result contract matched to Verity v4.0.0 (read from RaffleLabs/Verity `main`, not changed).**
   `Verity::play()` / `playGroup()` return `{entry, ticket, revealed, won, prize: {key, name, value_pence}}`.
   The package maps that with `fromVerityEntry()`: `ticketId = String(entry)`, `ticketNumber = ticket`,
   `prizeTierId = prize.key`. `tiersFromVerityPrizes()` maps `verity_instant_prizes` rows to prize tiers
   (rank from `sort`). An unplayed entry is refused, because Verity never returns an outcome before play.
2. **In Verity, fetching the result is the reveal.** `play()` sets `revealed_at` as it returns the outcome, so
   the real adapter's `getResults` should call `play`/`playGroup`, and `markRevealed` only needs to record
   "animation watched" (or do nothing). The game still calls `markRevealed` once per ticket in `play` and
   `revealAll` modes, never in `replay` or `preview`. A replay adapter should use `InstantWins::present()`.
3. **`PrizeTier` gained an optional `valuePence`.** Verity has `value_pence`; with it the running win total is
   a sum ("Won £55"), without it a count ("Won 2 wins").
4. **Every game is `plan()` + `read()` + `Stage`, and the stage never sees the result.** This is how rules 1
   and 2 are made structural rather than a promise. See `CLAUDE.md`.
5. **No Motion (framer) dependency.** The brief allows "Motion, SVG, CSS or canvas" for the four DOM games. CSS
   animations and one small canvas do the job and keep the shared kit well inside its 40 KB budget.
6. **`zod/mini` rather than full zod**, for the same budget reason. The schemas are ordinary zod 4 schemas.
7. **Styles ship inside the components** (`<style href precedence>`, a React 19 feature), so the platform
   needs no CSS import and server rendering works. Tailwind is not required by the package.
8. **Idle period is 3.5 seconds.** After it the stage plays itself. A result card left alone moves to the next
   ticket after 6 seconds, so an abandoned session still ends on the summary.
9. **"Reveal all"** finishes the current ticket's animation quickly, then resolves the remaining tickets
   straight to the summary (each still reported once through `onRevealComplete` and `markRevealed`).
10. **Scratch Card: a tap alone does not uncover a panel**; the player scratches (about half the foil) or uses
    the keyboard (Enter/Space on a panel) or "Scratch all". The symbol under a panel is fixed by position.
11. **Tiers and symbols.** Tier n (by rank) gets the skin's nth symbol; operators can override per tier with a
    built-in symbol or their own image. If there are more tiers than a skin has symbols, spare symbols from
    the library are used so two tiers never share a symbol.
12. **Chrome for tests.** Playwright's browser download is blocked in the build sandbox, so tests ran against
    the installed Chrome for Testing (`PW_CHROME`). CI installs Playwright's own Chromium.
