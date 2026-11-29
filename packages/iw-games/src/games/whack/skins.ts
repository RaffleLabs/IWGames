import type { Skin } from '../../kit/game';

export const whackSkins: readonly Skin[] = [
  {
    id: 'garden',
    name: 'Garden Moles',
    symbols: ['star', 'gift', 'coin', 'clover', 'heart', 'bolt'],
    decoys: [],
    look: {
      ground: '#58b368',
      groundDark: '#3f8f52',
      hole: '#2a1a12',
      body: '#8d5a3b',
      belly: '#e9c9a8',
      critter: 'mole',
    },
  },
  {
    id: 'moon',
    name: 'Moon Critters',
    symbols: ['rocket', 'planet', 'moon', 'star', 'bolt', 'gift'],
    decoys: [],
    look: {
      ground: '#6d6a8f',
      groundDark: '#4d4a6e',
      hole: '#17142b',
      body: '#59d38c',
      belly: '#c9f7dc',
      critter: 'alien',
    },
  },
];
