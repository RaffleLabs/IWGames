# Balloon Pop

**Component:** `@rafflelabs/iw-games/games/balloon` · **Rendering:** DOM + SVG + CSS · **Skins:** Party (`party`), Brand Colours (`brand`)

## How it plays

Twelve balloons bob on their strings. The player pops up to three (tap, or tab and press Enter). Each pop shows what
that balloon held: "Empty", or the prize. A winning ticket finds its prize on the first, second or third pop and stops
there; a losing ticket is three empty balloons. The balloons left over float away.

**No skill, no near-miss:** what a pop shows belongs to the pop, not to a balloon: whichever balloons are chosen, the
first pop shows the first find, the second the second. The balloons that were not popped are never opened, so a loss
never shows a prize that "was in the one next to it". A counter shows the pops left; it is not a score. Idle for 3.5
seconds and the remaining pops happen by themselves.

## Config options

All games share the operator config (`gameConfigSchema`): `skin`, `brandColor`, `colorMode`, `titleScreen`, `title`,
`winHeading`, `loseHeading`, `loseBody`, `sound`, `music`, `revealAll`, `autoPlay`, and `tierSymbols` (per tier: a built-in
`symbol` id and/or an `imageUrl`).

## How prize tiers map to symbols

The prize in the balloon is the tier's symbol (Party: gift, gold bars, coins, ticket, star, clover).
