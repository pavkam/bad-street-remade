import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the bulldog's attacks reach and do. */
export const hits = {
  [InteractionId.Bite]: hit(Impact.Combination, { height: 26, near: 14, far: 40, damage: 3 }),
};
