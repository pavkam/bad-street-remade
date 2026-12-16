import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the basket baller's attacks reach and do. */
export const hits = {
  [InteractionId.Basketball]: hit(Impact.Combination, { height: 30, near: 0, far: 32, damage: 4 }),
};
