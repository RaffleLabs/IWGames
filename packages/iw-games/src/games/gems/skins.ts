import type { Skin } from '../../kit/game';

export const gemsSkins: readonly Skin[] = [
  {
    id: 'cave',
    name: 'Crystal Cave',
    symbols: ['diamond', 'gem-ruby', 'gem-emerald', 'gem-sapphire', 'gem-amethyst', 'gem-topaz'],
    decoys: ['gem-opal', 'moon', 'bolt'],
    look: {
      tileA: 'var(--iw-highlight)',
      tileB: 'var(--iw-highlight-deep)',
      tileInk: 'var(--iw-on-highlight)',
      shape: '22%',
    },
  },
  {
    id: 'reef',
    name: 'Sunken Treasure',
    symbols: ['crown', 'shell', 'coin', 'key', 'anchor', 'gem-opal'],
    decoys: ['star', 'heart', 'planet'],
    look: {
      tileA: 'var(--iw-surface2)',
      tileB: 'var(--iw-surface)',
      tileInk: 'var(--iw-accent-text)',
      shape: '50%',
    },
  },
];
