import type { Skin } from '../../kit/game';

export const wheelSkins: readonly Skin[] = [
  {
    id: 'carnival',
    name: 'Carnival Lights',
    symbols: ['star', 'gift', 'coin', 'clover', 'heart', 'bolt'],
    decoys: [],
    look: {
      prize: 'var(--iw-highlight)',
      prizeInk: 'var(--iw-on-highlight)',
      miss: 'var(--iw-surface2)',
      missInk: 'var(--iw-muted)',
      rim: 'var(--iw-highlight-deep)',
      bulbs: '1',
    },
  },
  {
    id: 'sunburst',
    name: 'Sunburst',
    symbols: ['crown', 'diamond', 'coin', 'key', 'star', 'gift'],
    decoys: [],
    look: {
      prize: 'var(--iw-surface)',
      prizeInk: 'var(--iw-text)',
      miss: 'var(--iw-base)',
      missInk: 'var(--iw-muted)',
      rim: 'var(--iw-gold)',
      bulbs: '0',
    },
  },
];
