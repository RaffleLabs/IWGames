import type { Skin } from '../../kit/game';

export const plinkoSkins: readonly Skin[] = [
  {
    id: 'arcade',
    name: 'Arcade Drop',
    symbols: ['star', 'gift', 'coin', 'clover', 'heart', 'bolt'],
    decoys: [],
    look: { peg: 'glow', ball: 'gold', board: 'surface', ballSymbol: '' },
  },
  {
    id: 'sweet',
    name: 'Sweet Drop',
    symbols: ['crown', 'gift', 'heart', 'star', 'coin', 'clover'],
    decoys: [],
    look: { peg: 'highlight', ball: 'text', board: 'surface2', ballSymbol: 'sweet' },
  },
];
