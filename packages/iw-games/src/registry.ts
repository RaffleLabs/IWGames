import type { ComponentType } from 'react';
import type { GameId } from './kit/config';
import type { GameProps, Skin } from './kit/game';
import { bingoSkins } from './games/bingo/skins';
import { gemsSkins } from './games/gems/skins';
import { slotsSkins } from './games/slots/skins';
import { pinataSkins } from './games/pinata/skins';
import { plinkoSkins } from './games/plinko/skins';
import { whackSkins } from './games/whack/skins';
import { scratchSkins } from './games/scratch/skins';
import { wheelSkins } from './games/wheel/skins';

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
const entry = (
  id: GameId,
  name: string,
  skins: readonly Skin[],
  pixi: boolean,
  load: GameEntry['load'],
): GameEntry => ({ id, name, skins, pixi, load });

export const GAMES: Partial<Record<GameId, GameEntry>> = {
  scratch: entry('scratch', 'Scratch Card', scratchSkins, false, () => import('./games/scratch/index')),
  wheel: entry('wheel', 'Spin the Wheel', wheelSkins, false, () => import('./games/wheel/index')),
  gems: entry('gems', 'Gems', gemsSkins, false, () => import('./games/gems/index')),
  slots: entry('slots', 'Slots', slotsSkins, true, () => import('./games/slots/index')),
  plinko: entry('plinko', 'Plinko', plinkoSkins, true, () => import('./games/plinko/index')),
  bingo: entry('bingo', 'Bingo', bingoSkins, false, () => import('./games/bingo/index')),
  pinata: entry('pinata', 'Piñata', pinataSkins, true, () => import('./games/pinata/index')),
  whack: entry('whack', 'Whack-a-Mole', whackSkins, true, () => import('./games/whack/index')),
};

export function gameEntry(id: GameId): GameEntry {
  const g = GAMES[id];
  if (!g) throw new Error(`Game "${id}" is not available`);
  return g;
}
