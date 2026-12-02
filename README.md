# RaffleLabs instant-win games

Eight instant-win games for the RaffleLabs competition platform, as one React 19 package:
Scratch Card, Spin the Wheel, Gems, Slots, Plinko, Bingo, Piñata, Whack-a-Mole, Claw Machine, Hook a Duck
and Balloon Pop.

Every game only **reveals** a result that the Verity engine has already decided. Nothing a player does can change it.

```bash
pnpm install
pnpm dev        # playground: http://localhost:5173
pnpm test       # logic tests (5,000+ results per game)
pnpm e2e        # browser tests (PW_CHROME=/path/to/chrome to use an installed Chrome)
pnpm perf       # frame-rate and load-time budgets
pnpm size       # bundle budgets
```

- `PROGRESS.md`: current state and morning handover
- `CLAUDE.md`: how the code is organised and the rules it must keep
- `DECISIONS.md`: choices made during the build that need review
- `docs/INTEGRATION.md`: how to plug the games into the platform
- `docs/games/`: one page per game
- `ASSETS.md`: assets and licences (the illustrated art is AI-generated; see the note there)
