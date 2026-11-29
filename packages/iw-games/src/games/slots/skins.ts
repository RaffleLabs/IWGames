import type { Skin } from '../../kit/game';

/** A fun prize machine, not a casino: fruit, treasure and arcade themes; no 7s, BARs, chips or cards. */
export const slotsSkins: readonly Skin[] = [
  {
    id: 'fruit',
    name: 'Classic Fruit',
    symbols: ['star', 'cherry', 'lemon', 'orange', 'grapes', 'melon'],
    decoys: ['clover', 'heart', 'sweet'],
    look: { reel: '#0c0f12', trim: 'highlight', divider: '#262b31' },
  },
  {
    id: 'treasure',
    name: 'Treasure Cove',
    symbols: ['crown', 'diamond', 'coin', 'key', 'shell', 'anchor'],
    decoys: ['gem-opal', 'gem-ruby', 'gem-emerald'],
    look: { reel: '#0b1a22', trim: 'gold', divider: '#1b3442' },
  },
  {
    id: 'neon',
    name: 'Neon Arcade',
    symbols: ['bolt', 'rocket', 'planet', 'heart', 'moon', 'gift'],
    decoys: ['gem-amethyst', 'gem-topaz', 'sweet'],
    look: { reel: '#120a1f', trim: 'glow', divider: '#2a1647' },
  },
];
