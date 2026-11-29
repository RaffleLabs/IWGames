# Progress

_Last updated: workspace, shared kit, playground and Scratch Card in place._

## Status

| Step                                                                                           | State                                          |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Workspace, CI, CLAUDE.md                                                                       | done                                           |
| Shared kit (contract, adapters, rng, theme, sound, GameHost, GamePreview, celebration, config) | done, tested                                   |
| Playground                                                                                     | done                                           |
| 1 Scratch Card                                                                                 | built; logic tests pass; browser tests pending |
| 2 Spin the Wheel                                                                               | next                                           |
| 3 Gems, 4 Slots, 5 Plinko, 6 Bingo, 7 Piñata, 8 Whack-a-Mole                                   | not started                                    |

## Blocked

- **Push access to RaffleLabs/IWGames was refused for this session**, so the branch `build/games-v1` exists
  only in the session workspace and no pull request is open yet. Everything is committed locally.

## How to carry on

Read `CLAUDE.md`. Build the next game in `packages/iw-games/src/games/<id>/` (copy the shape of `scratch`),
add it to `src/registry.ts` and `test/defs.ts`, add its near-miss test, then run `pnpm test`.
