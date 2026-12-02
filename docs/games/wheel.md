# Spin the Wheel

**Component:** `@rafflelabs/iw-games/games/wheel` · **Rendering:** SVG + CSS · **Skins:** Carnival Lights (`carnival`), Sunburst (`sunburst`)

## How it plays

The player taps **SPIN** (or presses Enter/Space on it). The wheel spins 5 to 7 turns over 3.6 to 4.6 seconds, slows
and stops with the result under the fixed pointer; the segment it stopped on is outlined. Idle for 3.5 seconds and it
spins itself.

The stopping angle is fixed by the plan. The displayed outcome is read back from that angle, not from the result.

Hands-on controls: besides the SPIN button, the wheel can be taken hold of and turned with a finger; letting go spins it. How far or fast it was turned changes nothing.

## Config options

All games share the operator config (`gameConfigSchema`): `skin`, `brandColor`, `colorMode`, `titleScreen`, `title`,
`winHeading`, `loseHeading`, `loseBody`, `sound`, `music`, `revealAll`, `autoPlay`, and `tierSymbols` (per tier: a built-in
`symbol` id and/or an `imageUrl`).

## How prize tiers map to segments

The wheel is the same for every ticket in a competition: `max(8, 2 × tiers)` segments, alternating prize and "No win".
Every tier has a segment; the top prize has exactly one (gold). Each prize segment shows the tier's symbol (or the
operator's image) and its `valueLabel` (or name).

## Near-miss rules (`wheelNearMiss`)

- A losing stop is never on a segment next to the top prize.
- Every stop rests in the middle 60% of its segment, never near a dividing line.
