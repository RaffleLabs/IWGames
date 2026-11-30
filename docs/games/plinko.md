# Peg Drop (id `plinko`)

**Component:** `@rafflelabs/iw-games/games/plinko` · **Rendering:** PixiJS v8 · **Skins:** Arcade Drop (`arcade`), Sweet Drop (`sweet`)

## How it plays

The player taps **DROP**. The ball falls through a triangle of pegs, bouncing left or right at each row, into a slot.
Idle for 3.5 seconds and it drops itself.

**No live physics.** The path is scripted: the plan holds one left/right decision per peg row, shuffled from the ticket
seed so that the number of rights equals the target slot. The ball follows parabolic hops between the pegs it
strikes, with seeded hop times, so it looks natural, lands exactly where planned and replays identically.

Hands-on controls: the ball can be carried along the top and let go (or DROP pressed). A chute rolls it to the first peg from wherever it was released, so the route through the pegs is always the planned one.

## Config options

All games share the operator config (`gameConfigSchema`): `skin`, `brandColor`, `colorMode`, `titleScreen`, `title`,
`winHeading`, `loseHeading`, `loseBody`, `sound`, `music`, `revealAll`, and `tierSymbols` (per tier: a built-in
`symbol` id and/or an `imageUrl`).

## How prize tiers map to slots

The board is the same for every ticket: 9 slots (more when there are over 4 tiers), alternating empty and prize. The
top prize is the second slot from the left (gold); other tiers follow left to right by rank, each with its symbol and
`valueLabel`.

## Near-miss rules (`plinkoNearMiss`)

- A losing ball never lands in a slot beside the top prize.
