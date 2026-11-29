import type { Skin } from '../../kit/game';

/** A fun prize machine, not a casino: fruit, treasure and arcade themes; no 7s, BARs, chips or cards. */
export const slotsSkins: readonly Skin[] = [
  {
    id: 'fruit',
    name: 'Classic Fruit',
    symbols: ['star', 'cherry', 'lemon', 'orange', 'grapes', 'melon'],
    decoys: ['clover', 'heart', 'sweet'],
    look: { reel: '#fff8ea', trim: 'gold', divider: '#e7d8b8' },
  },
  {
    id: 'treasure',
    name: 'Treasure Cove',
    symbols: ['crown', 'diamond', 'coin', 'key', 'shell', 'anchor'],
    decoys: ['gem-opal', 'gem-ruby', 'gem-emerald'],
    look: { reel: '#12303f', trim: 'highlight', divider: '#0a1f2a' },
  },
  {
    id: 'neon',
    name: 'Neon Arcade',
    symbols: ['bolt', 'rocket', 'planet', 'heart', 'moon', 'gift'],
    decoys: ['gem-amethyst', 'gem-topaz', 'sweet'],
    look: { reel: '#160b26', trim: 'glow', divider: '#2a1647' },
  },
];
