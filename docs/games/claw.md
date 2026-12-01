# Claw Machine

**Component:** `@rafflelabs/iw-games/games/claw` · **Rendering:** DOM + SVG + CSS · **Skins:** Arcade (`arcade`), Candy Shop (`candy`)

## How it plays

A cabinet in the operator's brand colour holds a pile of capsules. The player slides the claw along its rail (drag on the glass, the ◀ ▶ buttons, or the arrow keys) and presses GRAB. The claw drops, closes on the
nearest capsule, carries it to the chute and lets go. The capsule opens: a winning ticket's prize symbol is inside; a
losing ticket's capsule says "Empty".

**No skill, no near-miss:** the claw always comes back with a capsule. It never slips, drops one or closes on air, so
there is no "nearly had it" moment. What is inside belongs to the ticket, not to a capsule: wherever the claw is
sent, the capsule it returns with holds the same thing, and the trip takes the same time for a win and a loss. Idle
for 3.5 seconds and the claw goes by itself.

## Config options

All games share the operator config (`gameConfigSchema`): `skin`, `brandColor`, `colorMode`, `titleScreen`, `title`,
`winHeading`, `loseHeading`, `loseBody`, `sound`, `music`, `revealAll`, `autoPlay`, and `tierSymbols` (per tier: a built-in
`symbol` id and/or an `imageUrl`).

## How prize tiers map to symbols

The prize inside the capsule is the tier's symbol (Arcade: gift, gold bars, coins, ticket, star, clover).
