# Assets and licences

**There are no third-party assets in this repository.**

| Asset                                                   | Source                                                                          | Licence                          |
| ------------------------------------------------------- | ------------------------------------------------------------------------------- | -------------------------------- |
| Symbol art (`packages/iw-games/src/art/symbols.ts`)     | Drawn in code for this project (SVG primitives)                                 | Original, owned by RaffleLabs    |
| Game visuals (cards, wheel, reels, pegs, piñata, moles) | Drawn in code (SVG, CSS, canvas, PixiJS graphics)                               | Original, owned by RaffleLabs    |
| Sound effects (`defaultManifest` in `src/kit/sound.ts`) | Synthesised at run time with the Web Audio API (oscillators and filtered noise) | Original; no audio files shipped |
| Background music                                        | A generated note loop in `SoundManager.startMusic()`                            | Original; off by default         |
| Fonts                                                   | The device's own rounded/system font stack; no font files shipped               | n/a                              |

Placeholder sounds: every sound is a named entry in the manifest. To use a licensed pack, pass a manifest
whose entries are `{ url: '/sounds/pop.mp3' }` and add the pack and its licence to this table.

## Code dependencies (runtime)

| Package              | Licence | Used for                                                       |
| -------------------- | ------- | -------------------------------------------------------------- |
| pixi.js 8            | MIT     | Slots, Plinko, Piñata, Whack-a-Mole rendering (separate chunk) |
| zod 4 (`zod/mini`)   | MIT     | Result contract and config schemas                             |
| react / react-dom 19 | MIT     | Peer dependency                                                |
