# Piñata

**Component:** `@rafflelabs/iw-games/games/pinata` · **Rendering:** PixiJS v8 · **Skins:** Fiesta Star (`fiesta`), Rainbow Burst (`rainbow`)

## How it plays

The player taps the piñata (or presses Enter/Space). Each hit swings and cracks it; after 3 to 5 hits it bursts and
showers sweets. A winning ticket's prize symbol bursts out in a ring of light; a losing ticket drops sweets only.

**No skill:** the number of hits is fixed by the ticket seed and is the same range for wins and losses. Every tap is
one hit, however hard or fast. Idle for 3.5 seconds and the remaining hits land by themselves.

Hands-on feedback: a stick swings in from the side that was tapped and knocks the piñata the other way; a few sweets shake loose on every hit before the last.

## Config options

All games share the operator config (`gameConfigSchema`): `skin`, `brandColor`, `colorMode`, `titleScreen`, `title`,
`winHeading`, `loseHeading`, `loseBody`, `sound`, `music`, `revealAll`, `autoPlay`, and `tierSymbols` (per tier: a built-in
`symbol` id and/or an `imageUrl`).

## How prize tiers map to symbols

The prize that bursts out is the tier's symbol (Fiesta Star: star, gift, coin, heart, clover, bolt).
