import { deathRoutes, openingClearRoutes } from './ending-routes.mjs';

// Tapes that dos-verification-v1 does not contain. The reference tools record them on the original
// (tools/reference/observations/extra.mjs) from these inputs: concrete menu keys and first-entry
// fields, as the tag's own recorder would supply.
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
