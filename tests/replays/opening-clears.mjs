import { deathRoutes, openingClearRoutes } from './ending-routes.mjs';

// Tapes recorded from these inputs: concrete menu keys and first-entry fields.
export const openingClearTapes = [...openingClearRoutes, ...deathRoutes].map(
  ({ id, name, level, checkpoint, frames, inputs, checkpointSeed }) => ({
    id,
    name,
    level,
    checkpoint,
    frames,
    menuKeys: [...Array(checkpoint === 0 && level <= 3 ? level - 1 : 0).fill('Digit1'), 'Digit4'],
    firstEntry: checkpointSeed,
    inputs,
  }),
);
