import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the gorilla's attacks reach and do. */
export const hits = {
  [InteractionId.Banana]: hit(Impact.Combination, { height: 32, near: 0, far: 24, damage: 2 }),
  [InteractionId.Arms]: hit(Impact.Combination, { height: 30, near: 0, far: 34, damage: 3 }),
};
