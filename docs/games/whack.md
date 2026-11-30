# Mole Madness (id `whack`)

**Component:** `@rafflelabs/iw-games/games/whack` · **Rendering:** PixiJS v8 · **Skins:** Garden Moles (`garden`), Moon Critters (`moon`)

## How it plays

A 3 × 3 field. The first tap (or 3.5 idle seconds) starts a round of about five seconds in which critters pop up on a
seeded schedule. Tapping one bonks it. At the end a last critter rises holding a sign: the prize symbol, or an empty
sign.

**No skill, no score.** Nothing is counted or shown as a score. The last critter, its hole and its sign are fixed by
the plan; whacking every critter, none of them, or nothing at all gives the same result. The hint text says so:
"Tap away for fun. Your result pops up at the end."

Hands-on feedback: a mallet comes down wherever the player taps, with a flash when one of them is bonked and a puff of dust on a miss. There is still no count of bonks.

## Config options

All games share the operator config (`gameConfigSchema`): `skin`, `brandColor`, `colorMode`, `titleScreen`, `title`,
`winHeading`, `loseHeading`, `loseBody`, `sound`, `music`, `revealAll`, and `tierSymbols` (per tier: a built-in
`symbol` id and/or an `imageUrl`).

## How prize tiers map to symbols

The sign shows the tier's symbol (Garden Moles: star, gift, coin, clover, heart, bolt).
