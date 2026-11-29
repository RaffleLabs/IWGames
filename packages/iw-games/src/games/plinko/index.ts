import { createGame } from '../../kit/GameHost';
import type { GameDefinition } from '../../kit/game';
import { planPlinko, readPlinko } from './plan';
import type { PlinkoPlan } from './plan';
import { plinkoSkins } from './skins';
import { PlinkoStage } from './Stage';

export const plinkoDefinition: GameDefinition<PlinkoPlan> = {
  id: 'plinko',
  name: 'Peg Drop',
  hint: 'Tap DROP and watch where the ball lands.',
  aspect: 0.8,
  mascot: 'coin',
  skins: plinkoSkins,
  plan: planPlinko,
  read: readPlinko,
  Stage: PlinkoStage,
};

const Plinko = createGame(plinkoDefinition);
export default Plinko;
export { Plinko };
