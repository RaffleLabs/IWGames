# Scratch Card

**Component:** `@rafflelabs/iw-games/games/scratch` · **Rendering:** DOM + one small canvas per panel · **Skins:** Silver Foil (`silver`), Golden Ticket (`gold`)

## How it plays

Nine foil panels in a 3 × 3 grid. The player scratches with a finger or mouse; a panel opens once about half its foil
is gone. Keyboard: Tab to a panel, Enter or Space opens it. **Scratch all** opens every panel. Three matching prize
symbols win that prize. If the player stops, the card finishes itself after 3.5 seconds.

What is under each panel is fixed by the plan before the first frame. Scratching only uncovers it.

Hands-on feedback: a coin follows the finger while scratching and bits of foil come away.

## Config options

All games share the operator config (`gameConfigSchema`): `skin`, `brandColor`, `colorMode`, `titleScreen`, `title`,
`winHeading`, `loseHeading`, `loseBody`, `sound`, `music`, `revealAll`, `autoPlay`, and `tierSymbols` (per tier: a built-in
`symbol` id and/or an `imageUrl`).

## How prize tiers map to symbols

Tier 1 (best rank) uses the skin's first symbol, tier 2 the second, and so on (Silver Foil: star, cherry, lemon,
grapes, orange, watermelon). An operator `imageUrl` replaces the symbol under the panels. A win is exactly three of
the winning tier's symbol.

## Near-miss rules (enforced by `scratchNearMiss` and tests)

- Nothing but the winning symbol ever appears three times; decoys never do.
- A card that does not win the top prize shows the top-prize symbol at most once.
