import type { Skin } from '../../kit/game';

export const pinataSkins: readonly Skin[] = [
  {
    id: 'fiesta',
    name: 'Fiesta Star',
    symbols: ['star', 'gift', 'coin', 'heart', 'clover', 'bolt'],
    decoys: ['sweet'],
    look: { cones: '7', c1: '#ff4f81', c2: '#ffc93c', c3: '#2ec4b6', c4: '#7b5cff' },
  },
  {
    id: 'rainbow',
    name: 'Rainbow Burst',
    symbols: ['crown', 'gift', 'diamond', 'star', 'coin', 'heart'],
    decoys: ['sweet'],
    look: { cones: '5', c1: '#ef476f', c2: '#06d6a0', c3: '#118ab2', c4: '#ffd166' },
  },
];
