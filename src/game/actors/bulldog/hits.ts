import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the bulldog's attacks reach and do. */
export const hits = {
  [InteractionId.Bite]: hit(Impact.Combination, { height: -13, near: 7, far: 20 }, 3),
};
