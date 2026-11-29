import { lazy, Suspense, useEffect, useState } from 'react';
import type { ComponentType, CSSProperties } from 'react';
import type { GameId } from './kit/config';
import { parseConfig } from './kit/config';
import type { GameProps } from './kit/game';
import { kitCss } from './kit/styles';
import { buildTheme } from './kit/theme';
import { gameEntry } from './registry';

const cache = new Map<GameId, ComponentType<GameProps>>();
function lazyGame(id: GameId) {
  let C = cache.get(id);
  if (!C) {
    // If the chunk fails to load, forget it so remounting the game tries again.
    C = lazy(() =>
      gameEntry(id)
        .load()
        .catch((e: unknown) => {
          cache.delete(id);
          throw e;
        }),
    );
    cache.set(id, C);
  }
  return C;
}

function Shell({ props }: { props: GameProps }) {
  const config = parseConfig(props.config);
  const theme = props.theme ?? buildTheme(config.brandColor, config.colorMode);
  return (
    <div
      className={`iw-root${props.className ? ' ' + props.className : ''}`}
      style={theme.cssVars as CSSProperties}
      data-iw-game={config.game}
      data-iw-state="loading"
    >
      <style href="iw-kit" precedence="iw">
        {kitCss}
      </style>
      <div className="iw-bar" />
      <div className="iw-stagewrap">
        <div className="iw-state" role="status">
          <div className="iw-spinner" />
          Loading game…
        </div>
      </div>
      <div className="iw-foot" />
    </div>
  );
}

/**
 * The one component the platform needs: renders the game named in `config.game`.
 * On the server (and on the first client render) it draws a themed placeholder; the game's code
 * chunk is requested only in the browser, after mount.
 */
export function InstantWinGame(props: GameProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const shell = <Shell props={props} />;
  if (!mounted) return shell;
  const Game = lazyGame(parseConfig(props.config).game);
  return (
    <Suspense fallback={shell}>
      <Game {...props} />
    </Suspense>
  );
}
