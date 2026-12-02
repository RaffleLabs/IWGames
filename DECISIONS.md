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
13. **Pixi is imported in pieces, with the WebGL renderer created directly** (`src/kit/pixi-lib.ts`): no
    `Application`, no WebGPU, events, filters or text. That took the Pixi chunk from about 276 KB to about 123 KB
    gzipped, which is what gets the Pixi games inside the 1.5 s Fast 3G budget. Labels on Pixi stages are DOM.
    Pixi games also start fetching Pixi at the same moment as their own chunk.
14. **Adaptive resolution on Pixi stages.** If frames run slower than about 45fps the canvas renders at a lower
    internal resolution (never below half) and stays there. No masks are used anywhere (covers and cut-outs do the
    clipping), and multisampling is off on high-density screens.
15. **Near-miss rules are strict for the top prize, and looser below it. Please review.** As the brief lists, a
    loss never shows two top-prize symbols, never stops beside the top prize, and never leaves a bingo line one
    short. Lower-tier symbols can still appear twice on a losing scratch card, gems board or 5-reel payline
    (never three times; never a pair on a 3-reel payline). Making that "at most one of each prize symbol on a loss"
    is a small change in each `*NearMiss` filter if you want the stricter reading.
16. **Gems: the gem belongs to the pick, not the tile**, and unopened tiles are never revealed. This is what
    makes the player's choice of tile unable to matter. A replay opens seeded tiles, not the ones originally tapped.
17. **Bingo, Piñata and Whack-a-Mole carry the prize tier in the plan directly** (a completed line, what is
    inside, the sign). Their `read()` therefore proves less than the symbol-matching games' does; the run-time
    check in GameHost (decision 21) and the stage-picture browser tests cover them.
18. **Operator prize images** are used as symbols in Scratch Card, Gems and on the wheel, and on every win card.
    The Pixi games (Slots, Plinko, Piñata, Whack-a-Mole) use built-in symbols only for now.
19. **Game names.** "Plinko" and "Whack-a-Mole" are the brief's names and competitors use them, but both are
    other companies' trademarks. Operator-facing names are one string each in `registry.ts` if you want to rename
    them (for example "Peg Drop", "Mole Mayhem").
20. **Zero-value Verity prizes** (a free ticket, goods) are shown by name and never as "£0", and are left out of
    the cash total.
21. **GameHost checks every ticket before the game starts**: it plans all tickets and confirms that what each
    will display equals its result. If any does not, or a layout cannot be made, the player sees the error
    state and no game. Config with two tiers sharing an image or symbol is rejected for the same reason.
22. **Reduced motion** gets a still reveal (no spin, flip, shake or confetti). "Reveal all" with reduced motion
    never spins the wheel more than one turn.
23. **Visual baselines** in `e2e/__screenshots__` were made on the build machine (its fonts, software WebGL).
    They will need regenerating once on the CI runner: `pnpm e2e --update-snapshots`.
24. **Frame rates were measured with software WebGL** (no GPU in the build sandbox or on GitHub runners), CPU
    throttled 4×, at device scale factor 2. Real phones have a GPU, so this is the pessimistic case; it has not
    been checked on a physical mid-range phone.
25. **Fresh-eyes review.** A separate reviewer agent read the whole codebase against the brief. Fixed from its
    report: a prize symbol among the piñata's sweets, scenes resetting if the theme object changed, a slots reel
    overshoot, the wheel still spinning under reduced motion, a dead end with no tickets, "£0" prizes, lost
    keyboard focus between tickets, preview crashing on half-typed settings, refetching with an inline adapter.
    Not fixed, listed in `PROGRESS.md` under known issues.

## Added by the audit (29 November)

26. **The frame-rate test now throttles the CPU before the page loads**, not just before the tap. A slow phone
    is slow from the start. This is a change to a test, so please check you agree with it (`e2e/perf.spec.ts`).
    The 45fps threshold itself is unchanged and the test is still strict.
27. **"Try again" after a failed game download reloads the page.** Browsers remember a failed import, so
    nothing less works. Safe because the engine returns the same result for a ticket every time.
28. **A badly set-up competition shows the game's error state** ("This game is not set up correctly") rather
    than throwing. The platform gets no callback for this yet; an `onError` prop is recommended.
29. **Adaptive quality restores full resolution** if stepping all the way down did not make frames faster
    (for example a 30fps cap in a phone's low-power mode), and then stops adjusting.
30. **Operator image addresses** must be http(s), site-relative (`/…`) or an inline `data:image`. Anything else
    is rejected when the config or the prize tiers are parsed.
31. **Wheel labels are cut to 8 characters** (7 plus an ellipsis) so they never run under the hub, and Plinko
    drops its slot labels above 11 slots. Operators with long prize names should set a short `valueLabel`.
32. **Confetti renders at one canvas pixel per CSS pixel** on every device, for speed.

## Added by the restyle (29 November)

33. **The look now follows the eight approved mockups.** Dark stage, one accent colour, italic wordmark title,
    glowing accent frames, pill buttons, "Powered by RaffleLabs" in the footer (`poweredBy: false` hides it).
    The default accent is RaffleLabs green `#8CE05F`. Everything coloured still comes from the operator's one
    brand colour; dark mode now keeps the stage near-black instead of tinting it heavily.
34. **Three games were renamed** to steer clear of other people's trade marks and of casino wording:
    Slots is "Prize Machine", Plinko is "Peg Drop", Whack-a-Mole is "Mole Madness". The ids in code and config
    (`slots`, `plinko`, `whack`) are unchanged, so nothing stored needs migrating.
35. **Illustrated art is served as static files, not bundled.** Bundling 1 MB of pictures would have broken
    the 60 KB per-game budget. Pictures load in the background: the game is playable before they arrive, and a
    symbol that fails falls back to the code-drawn one. New config field `assetBase` (default `/iw-games/`).
36. **Only symbols, characters and textures are pictures.** Frames, wheel, cabinet, pegs, tiles and bingo
    balls are drawn in code so they recolour with the brand. The illustrated symbols keep their own colours.
37. **The title wordmark shows only on tall screens** (game area 720px or taller). On short phones the play
    area gets the space.
38. **Piñata has a visible TAP button** as in the mockup; tapping the piñata itself still works. Bingo has no
    big "BINGO!" button: it would imply the player has to spot the line, and the outcome is already decided.
    Mole Madness shows no score, for the same reason.
39. **The last mole is drawn larger, holding a sign with the prize picture on it** (a blank sign for no win).
    The characters come with their own mound, so they pop by growing from the feet rather than rising
    through a clipped hole.
40. **Operator prize images now work in every game**, including Piñata and Mole Madness.

## Added by the screens polish (30 November)

41. **After "Reveal all", the summary uncovers the unseen tickets one at a time**, with the total counting
    up, a tick or chime per row, a finale and a "Skip" button. This is presentation only: every result on the
    list was decided, checked and reported to the host app (`onRevealComplete`, `onAllComplete`,
    `markRevealed`) before the list starts moving. A host app that navigates away inside `onAllComplete` will
    cut the animation short, so wait for the player to leave the screen instead.
42. **The list speeds up for big batches** (about 0.4s a ticket for a few, down to 0.11s for 50), so the whole
    reveal takes a few seconds. Tickets the player already watched in the game are shown at once, and a win
    is never celebrated twice. Reduced motion and the looping preview show the whole list immediately.
43. **For its first half second the result card ignores Enter and Space.** It takes keyboard focus as it
    appears, and a key still held from playing the game used to dismiss it before it could be read.
44. **Result card, title screen and list rows use the illustrated prize symbol** in place of the trophy
    icon; each new ticket's stage eases in.

## Added by the interaction pass (30 November)

45. **Every game got hands-on controls and physical feedback, all inside the fairness rules.** Each new
    control can only start the reveal or bring its next step forward; `e2e/interaction.spec.ts` proves the
    forced result survives every way of using them.
    - **Prize Machine:** the reels loop until stopped. STOP (or a tap on the reels) stops the next reel, left
      to right; left alone, they stop by themselves. A lever can be pulled to spin. Lights chase, the cabinet
      knocks as each reel lands, sparks fly from a winning line. No reel ever slows down "nearly" on a symbol:
      every stop uses the same fixed deceleration.
    - **Gems:** tiles shatter, the gem flies to a tray of six that fills in pick order. The tray deliberately
      shows no "2 of 3" meter: counting towards a match would dress a loss up as a near-miss.
    - **Spin the Wheel:** the wheel can be taken hold of and turned; letting go spins it. How far or fast it
      was turned changes nothing. The landing has no overshoot (an overshoot past a segment edge would be a
      near-miss).
    - **Peg Drop:** the ball can be carried along the top and let go; a chute rolls it to the first peg, so the
      route through the pegs is the planned one from any starting point.
    - **Bingo:** a called number on the card is marked at once; the ink goes on when the player taps the
      square, or by itself after about a second. Nothing waits on the tap.
    - **Piñata:** a stick swings in from the side that was tapped, sweets shake loose on every hit.
    - **Mole Madness:** a mallet comes down wherever the player taps, with a flash on a bonk and dust on a miss.
    - **Scratch Card:** a coin follows the finger and foil dust comes away.
46. **Phones buzz briefly on hits and reveals** (`navigator.vibrate`, where supported; never in previews or
    with reduced motion).
47. **If the canvas cannot start, the reason is logged** (`[iw-games] canvas unavailable`) so an integrator can
    see why; the game still gives its result.

## Added after phone testing and the competitor recordings (30 November)

48. **The three games are called Slots, Plinko and Whack-a-Mole again**, at Liam's request. This reverses
    decision 34. "Plinko" (Hasbro) and "Whack-a-Mole" (Mattel) are registered trade marks, so take advice
    before using those names in adverts; an operator can still override any title in config.
49. **Win or no win is stamped across the game** for about a second and a half ("YOU WON! £50" in gold, or
    the no-win heading in red), then clears and leaves the finished game in view. The stage keeps a gold or
    red outline and the card below is coloured the same way. Slots also shows the prize on the machine.
50. **Slots was redrawn as a slot machine**: white reel strips, one full row with half-rows above and below,
    shaded drum edges, a metal window frame, a marquee and base with chasing bulbs. The lever was removed.
    Reels stop quickly by themselves (STOP still brings the next stop forward).
51. **Whack-a-Mole shows one peeking out of a hole while it waits** (the round still starts on the first
    tap, and that tap can bonk the one peeking); they stay up longer; every tap
    swings a wooden hammer drawn in the page (it answers the finger at once) and a bonk shows "BONK!".
52. **A real bug behind "Whack-a-Mole is buggy":** three canvas games registered their own CSS under one
    shared style name. React keeps one style per name, so whichever game was shown second on a page lost its
    CSS; for Whack-a-Mole that was the layout of the tap targets. Each game now has its own style name, and
    a test guards it.
53. **Scratching was rewritten for phones**: strokes are joined into lines (a fast finger used to leave dots),
    positions are measured once per stroke instead of on every movement, every finger position the phone
    reports is used, and the foil-dust effect was removed.
54. **The reveal-all list was calmed down**: rows simply appear one after another, wins in gold and losses
    small and muted; no placeholders, shimmer, flipping, progress bar or per-loss sound. Decision 41 otherwise
    stands.

## Added by the screen-size pass (30 November)

55. **One centred column on wide screens.** The top bar, title, game, hint and result card share a column
    that is 620px wide by default and grows to 860px on a tall monitor, so nothing is stranded at the edges.
56. **Side-by-side on short, wide screens** (a phone on its side, a wide embed): the game takes the full
    height on the left; the ticket count, total, hint, "Reveal all" and the result card sit in a column on
    the right. The reveal-all list puts the total on the left and the list on the right.
57. **Layout follows the game's own box, not the browser window**, so it behaves the same embedded in a page
    section as it does full screen. (This needed one extra wrapper element, `.iw-layout`.)
58. **The title always fits on one line** (it shrinks to fit) and shows only when the box is 780px or taller.
59. **On phones 360px wide or less the result card drops its picture** so "YOU WON!" and the prize fit.
60. **Every game is tested at eight sizes** (320x568 up to 1920x1080, portrait and landscape): the game gets
    at least half the shorter side, nothing is cut off, nothing scrolls. `e2e/viewports.spec.ts`.

## Added by the second tidy pass (30 November, evening)

61. **Auto-play.** A button beside "Reveal all" makes the tickets play themselves one after another, with the
    result shown for 1.5s between them, until the player presses Stop. It is the same hands-off reveal an idle
    player already gets, started on purpose; it changes no result and reports each ticket once. Operators can
    hide it with `autoPlay: false`. It only appears when there is more than one ticket.
62. **The gold or red outline round a finished game was removed.** It drew a second frame round games that
    already have one. Win or no win is carried by the stamp and by the card, which is now tinted red for no
    win as well as gold for a win. (This amends decision 49.)
63. **Spent buttons are hidden once a ticket is revealed** (SPIN, DROP), so the only live control is Next.
64. **The piñata's two halves land at the sides and stay** as the broken shell, so a no-win burst is not an
    empty box.
65. **Slots shows the prize on its marquee**, clear of the reels. **The Plinko ball has a dark rim** so it
    still shows when it comes to rest on a slot of its own colour.

## Added with Claw Machine, Hook a Duck and Balloon Pop (1 December)

66. **Three pick-one games, and the pick never matters.** In all three the plan holds one find for the
    ticket (what is in the capsule, under the duck, in each pop), not a prize hidden in one particular place.
    Whatever the player chooses shows it. This is the same rule as Gems and Scratch Card.
67. **The claw always comes back with a capsule.** Real claw machines are built round the claw slipping; that
    is a near-miss, so ours cannot slip, drop or close on air. A losing ticket's capsule is simply empty, and
    the trip takes the same time either way.
68. **Nothing unchosen is ever opened.** The other ducks stay the right way up, the other capsules stay
    shut and the unpopped balloons float away, so a loss never shows "where the prize was".
69. **Balloon Pop gives three pops; a win stops at its prize.** A loss is exactly three empty balloons. The
    counter shows pops left and is not a score.
70. **Skin lists ship as one shared file.** The registry needs every game's skins for pickers; eleven tiny
    files became one (and the shared kit dropped from 40.0 KB to 37.7 KB with three more games in it).

## Playing-experience pass (1 December)

71. **Games fill a phone screen.** A game may declare a taller shape (`tall`) and every game was reshaped
    for a portrait phone: Slots shows three full rows under a lit sign, Plinko has a taller board, the wheel
    stands over its SPIN button, the scratch card is a ticket with a header, Hook a Duck sits in a stall and
    the Claw Machine has a sign over the glass. Nothing about the plans changed.
72. **"Reveal all" and "Auto-play" are quiet links, not buttons.** The game's own button is the loudest
    thing on the screen. The links keep a 44px touch target.
73. **The win or no-win stamp no longer covers the win.** It sits by the controls (at the top for Plinko,
    whose reveal is at the bottom), the amount counts up, and a win flashes gold behind it.
74. **The "Won" pill is hidden until something has been won.** "Won 0" before the first ticket read as a loss.
75. **Machines show the top prize** (Slots sign, scratch ticket, claw sign, duck stall). It is the top tier
    from the competition's own prize list, the same for every ticket.
76. **The last reel in Slots takes a beat longer, on every ticket alike.** Anticipation without a near-miss:
    the pause is the same for a win and a loss and what the reels show still passes the near-miss filter.
77. **On a wide screen the title is one line**, so the game gets the height.

## Per-game polish (2 December)

78. **Confetti covers the whole game, not just the stage.** Bigger wins fire from both bottom corners; the
    top prize also rains from above. Still seeded from the ticket, so a replay throws the same confetti.
79. **A win has a gold sunburst behind the stamp; a no-win stamp is smaller, grey and quicker.** The loss
    is still unmistakable, but it no longer shouts. The sunburst is still (a turning one cost frames).
80. **Whack-a-Mole: the last sign shows a cross when there is no prize**, so a blank board is never read as
    a picture that failed to load. The spoken text says the same.
81. **Slots pours coins from the winning line.** Drawn in code, on a win only, after the reels have stopped.
82. **Whack-a-Mole and Piñata show the top prize on a plaque**, like the other machines, and fill the phone.
