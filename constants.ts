import { Dimensions } from './types';

export const DEFAULT_DIMENSIONS: Dimensions = {
  length: 50,
  width: 35,
  height: 20,
  unit: 'cm'
};

export const STEPS = [
  { id: 1, label: 'Containers', value: 'CONTAINERS' },
  { id: 2, label: 'Items', value: 'ITEMS' },
  { id: 3, label: 'Optimization', value: 'RESULTS' },
];