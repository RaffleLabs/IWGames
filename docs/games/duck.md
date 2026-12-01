# Hook a Duck

**Component:** `@rafflelabs/iw-games/games/duck` · **Rendering:** DOM + SVG + CSS · **Skins:** Fairground (`fairground`), Rainbow Ducks (`rainbow`)

## How it plays

Seven ducks drift round a pond. The player taps one (or tabs to it and presses Enter). A hook lifts it out of the
water on a line and it turns over to show its underside: a winning ticket's prize symbol, or "No prize".

**No skill, no near-miss:** what is underneath belongs to the ticket, not to a duck: whichever duck is hooked shows
the same thing. The other ducks are never turned over, so there is no "it was under that one". The ducks move slowly
and every tap on a duck hooks it; there is nothing to time. Idle for 3.5 seconds and a duck is hooked by itself.

## Config options

All games share the operator config (`gameConfigSchema`): `skin`, `brandColor`, `colorMode`, `titleScreen`, `title`,
`winHeading`, `loseHeading`, `loseBody`, `sound`, `music`, `revealAll`, `autoPlay`, and `tierSymbols` (per tier: a built-in
`symbol` id and/or an `imageUrl`).

## How prize tiers map to symbols

The picture under the duck is the tier's symbol (Fairground: gift, gold bars, coins, ticket, star, clover).
