import type { ComponentType } from 'react';
import type { GameId } from './kit/config';
import type { GameProps, Skin } from './kit/game';
import { scratchSkins } from './games/scratch/skins';

export type GameEntry = {
  id: GameId;
  name: string;
  skins: readonly Skin[];
  /** True when the game renders with PixiJS (loaded as its own shared chunk on first use). */
  pixi: boolean;
  /** Loads the game's code chunk. Only ever called in the browser. */
  load: () => Promise<{ default: ComponentType<GameProps> }>;
};

/** Every game, without its code: names and skins for pickers, and a loader for the chunk. */
export const GAMES: Partial<Record<GameId, GameEntry>> = {
  scratch: {
    id: 'scratch',
    name: 'Scratch Card',
    skins: scratchSkins,
    pixi: false,
    load: () => import('./games/scratch/index'),
  },
};

export function gameEntry(id: GameId): GameEntry {
  const g = GAMES[id];
  if (!g) throw new Error(`Game "${id}" is not available`);
  return g;
}
