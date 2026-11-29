import type { Skin } from '../../kit/game';

export const bingoSkins: readonly Skin[] = [
  {
    id: 'hall',
    name: 'Classic Hall',
    symbols: ['star', 'gift', 'coin', 'clover', 'heart', 'bolt'],
    decoys: [],
    look: { daub: '50%', cell: '14%', ball: 'var(--iw-highlight)', ballInk: 'var(--iw-on-highlight)' },
  },
  {
    id: 'neon',
    name: 'Neon Night',
    symbols: ['bolt', 'planet', 'rocket', 'moon', 'heart', 'star'],
    decoys: [],
    look: { daub: '24%', cell: '50%', ball: 'var(--iw-gold)', ballInk: 'var(--iw-on-gold)' },
  },
];
