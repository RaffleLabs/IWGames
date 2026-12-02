# Gems

**Component:** `@rafflelabs/iw-games/games/gems` · **Rendering:** DOM + CSS 3D flips · **Skins:** Crystal Cave (`cave`), Sunken Treasure (`reef`)

## How it plays

A 4 × 4 grid of hidden tiles. The player opens 6 of them; each flips to show a gem. Three matching gems win that
prize. Idle for 3.5 seconds and the remaining picks open themselves.

**The gem belongs to the pick, not the tile.** The plan is a list of six gems in the order they will be revealed; the
first tile opened shows the first, whichever tile it is. Choosing different tiles cannot change anything, and unopened
tiles are never revealed (there is nothing under them to "just miss").

Hands-on feedback: a tapped tile shatters and its gem flies to a tray of six that fills in pick order. The tray shows the gems found and how many picks are left, and deliberately no "2 of 3" meter.

## Config options

All games share the operator config (`gameConfigSchema`): `skin`, `brandColor`, `colorMode`, `titleScreen`, `title`,
`winHeading`, `loseHeading`, `loseBody`, `sound`, `music`, `revealAll`, `autoPlay`, and `tierSymbols` (per tier: a built-in
`symbol` id and/or an `imageUrl`).

## How prize tiers map to gems

Tier 1 uses the skin's first symbol (Crystal Cave: diamond, ruby, emerald, sapphire, amethyst, topaz).

## Near-miss rules (`gemsNearMiss`)

- A win shows exactly three of the winning gem, the third arriving on the last pick.
- Nothing else appears more than twice, and the top-prize gem at most once unless it is the win.

## Note on replays

A replay opens tiles in the plan's seeded order, so it shows the same gems in the same order, but not necessarily on
the tiles the player originally tapped (the package does not record taps).
