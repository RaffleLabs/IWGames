import type { Skin } from '../../kit/game';

export const scratchSkins: readonly Skin[] = [
  {
    id: 'silver',
    name: 'Silver Foil',
    symbols: ['star', 'cherry', 'lemon', 'grapes', 'orange', 'melon'],
    decoys: ['clover', 'heart', 'bolt', 'moon', 'sweet'],
    look: { foilA: '#f2f4f7', foilB: '#9aa3b2', foilInk: '#5b6472', card: 'plain' },
  },
  {
    id: 'gold',
    name: 'Golden Ticket',
    symbols: ['crown', 'diamond', 'coin', 'key', 'shell', 'anchor'],
    decoys: ['gift', 'heart', 'moon', 'rocket', 'planet'],
    look: { foilA: '#ffe9a8', foilB: '#d49b1f', foilInk: '#8a5a00', card: 'ticket' },
  },
];
