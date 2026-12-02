# Bingo

**Component:** `@rafflelabs/iw-games/games/bingo` · **Rendering:** DOM + CSS · **Skins:** Classic Hall (`hall`), Neon Night (`neon`)

## How it plays

A 5 × 5 75-ball card with a free centre square. Twelve numbers are called; numbers on the card are marked
automatically. The player taps **Start / Call** to call the next number, or waits and the calls continue by
themselves. A completed row, column or diagonal wins.

Hands-on controls: each press of Call (or a tap on the ball) calls the next number. A called number on the card is marked at once; its ink goes on when the player taps the square, or by itself after about a second.

## Config options

All games share the operator config (`gameConfigSchema`): `skin`, `brandColor`, `colorMode`, `titleScreen`, `title`,
`winHeading`, `loseHeading`, `loseBody`, `sound`, `music`, `revealAll`, `autoPlay`, and `tierSymbols` (per tier: a built-in
`symbol` id and/or an `imageUrl`).

## How prize tiers map to the card

A winning card completes exactly one line, on the last call, and that line pays the ticket's prize tier (shown on the
win card). The free square shows the top tier's symbol as decoration.

## Near-miss rules (`bingoNearMiss`)

- A losing card never has more than 3 squares marked in any line (the free square counts), so it is never one away.
- A winning card has exactly one complete line and no line complete before the final call.
