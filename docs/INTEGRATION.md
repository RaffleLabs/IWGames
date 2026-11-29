# Plugging the games into the RaffleLabs platform

The platform (Laravel 12, Inertia 2, React 19, server-rendered storefronts) imports `@rafflelabs/iw-games` as a
package. Nothing in the package talks to a server by itself: the platform supplies an **engine adapter**.

## 1. Install

Add the package to the platform workspace (git dependency or `packages/iw-games`, next to `packages/verity`).
Peer dependencies: `react` and `react-dom` 19. Runtime dependencies: `zod` and `pixi.js` 8 (Pixi is only fetched
by the browser when a Pixi game is opened).

The package's `exports` point at `dist/`, so build it (`pnpm --filter @rafflelabs/iw-games build`) or let the
platform's Vite resolve the source with an alias, as the playground does.

### Serve the artwork

The build puts the pictures in `dist/iw-games/` (symbols, characters, textures; about 1 MB, fetched only as a
game needs them). Copy or symlink that folder into the platform's public directory so it is served at
`/iw-games/`. To serve it from somewhere else (a CDN, say), set `assetBase` in the game config to that
address, ending in `/`.

## 2. Render a game

```tsx
import { InstantWinGame } from '@rafflelabs/iw-games';

<InstantWinGame
  adapter={verityAdapter} // see below
  ticketIds={entryIds} // Verity entry ids, as strings, in play order
  tiers={tiers} // tiersFromVerityPrizes(competition.instantPrizes)
  config={competition.gameConfig} // validated with gameConfigSchema when the operator saves it
  mode="play" // 'play' | 'revealAll' | 'replay' | 'preview'
  onRevealComplete={(ticketId, outcome) => {
    /* refresh wallet, analytics */
  }}
  onAllComplete={(reveals) => {
    /* show "back to my tickets" */
  }}
/>;
```

`InstantWinGame` is safe in a server-rendered Inertia page: on the server it renders a themed placeholder, and
the game's code chunk is requested only in the browser. Give its container a height (for example
`h-[min(100dvh,720px)]`); the game fills it.

## 3. The engine adapter (the one piece the platform must write)

```ts
import type { EngineAdapter } from '@rafflelabs/iw-games';
import { fromVerityEntry } from '@rafflelabs/iw-games';

export const verityAdapter: EngineAdapter = {
  // POST /instant-wins/play  ->  Verity::play($entry) for each id (or playGroup for an order)
  async getResults(ticketIds) {
    const res = await fetch('/instant-wins/play', {
      method: 'POST',
      headers,
      body: JSON.stringify({ entries: ticketIds }),
    });
    if (!res.ok) throw new Error('Could not load results');
    return (await res.json()).entries.map(fromVerityEntry);
  },
  // Optional bookkeeping ("animation watched"). Verity already marked the entry revealed in play().
  async markRevealed(ticketId) {
    void navigator.sendBeacon?.(`/instant-wins/${ticketId}/watched`);
  },
};
```

Rules the endpoint must keep (they are Verity's own rules, see its `INTEGRATION.md` section 9):

- Call the engine first, then animate. The game never shows anything the engine did not return.
- `play()` is safe to retry: an entry already played returns its result again. The game relies on that for its
  "Try again" state after a network failure.
- Return the entries **in the order asked for**; the game refuses a response that does not match.
- Authorise that the entries belong to the signed-in customer.

For **replays** from the customer's account, use a read-only endpoint built on `InstantWins::present($entry)` and
render with `mode="replay"`. The game then never calls `markRevealed`, and plays the identical animation because
everything cosmetic is seeded from the entry id.

## 4. Operator dashboard: the live customise preview

```tsx
import { GamePreview, InstantWinGame, GAMES, gameConfigSchema } from '@rafflelabs/iw-games';

<GamePreview Game={InstantWinGame} config={draftConfig} tiers={tiers} />;
```

`GAMES` lists every game with its skins (names and ids) for the pickers without loading any game code.
`gameConfigSchema` (zod) is the shape to validate and store per competition; `parseConfig` fills the defaults.
Store the operator's brand colour once and pass it as `config.brandColor`; the theme engine does the rest.

## 5. Sounds

The default sounds are synthesised placeholders. To ship a licensed pack, build a `SoundManifest` whose entries
are `{ url }` and pass it to `SoundManager.setManifest` (a `soundManifest` prop on the host is the natural next
step; it is listed under "what's next" in `PROGRESS.md`). Record the pack in `ASSETS.md`.

## 6. Checklist before going live

- [ ] Real adapter written and covered by a platform test (retry, order, authorisation).
- [ ] `tiersFromVerityPrizes` given `meta.image_url` for prize images, if operators upload them.
- [ ] Content-Security-Policy allows inline `<style>` (the package ships its CSS in the components) or a nonce is added.
- [ ] Meta ad review: Prize Machine (id `slots`) uses fruit/treasure/arcade themes and no casino wording; check operator-entered copy too.
- [ ] Visual baselines regenerated on the CI runner (`pnpm e2e --update-snapshots`) and committed.
