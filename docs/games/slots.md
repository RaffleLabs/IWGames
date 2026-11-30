# Prize Machine (id `slots`)

**Component:** `@rafflelabs/iw-games/games/slots` · **Rendering:** PixiJS v8 · **Skins:** Classic Fruit (`fruit`), Treasure Cove (`treasure`), Neon Arcade (`neon`)

## How it plays

Three reels (or five: `reels: 5`), three rows visible, one payline across the middle. The player taps **SPIN**; reels
stop left to right, and a full payline of one prize symbol wins. Idle for 3.5 seconds and it spins itself.

Hands-on controls: SPIN (or pulling the lever) starts the reels looping. STOP, or a tap on the reels, stops the next reel, left to right; left alone, the reels stop by themselves in turn. Stopping early only brings a stop forward: where each reel lands was fixed by the plan, and every stop uses the same deceleration.

## Config options

All games share the operator config (`gameConfigSchema`): `skin`, `brandColor`, `colorMode`, `titleScreen`, `title`,
`winHeading`, `loseHeading`, `loseBody`, `sound`, `music`, `revealAll`, and `tierSymbols` (per tier: a built-in
`symbol` id and/or an `imageUrl`).

Extra option: `reels`: `3` (default) or `5`.

## How prize tiers map to symbols

Tier 1 uses the skin's first symbol (Classic Fruit: star, cherry, lemon, orange, grapes, watermelon). The themes are
prize-machine themes: there are no 7s, BARs, chips or cards. Operator images are not used on the reels (they are
shown on the win card).

## Near-miss rules (`slotsNearMiss`, applied to the stopped window and to the resting window before the spin)

- Loss, 3 reels: no two matching symbols on the payline. Loss, 5 reels: nothing three times.
- Loss: the top-prize symbol is visible at most once in the whole window; no diagonal lines up.
- Always: the rows above and below the payline never line up or come one short; a win shows the winning symbol only on the payline.
