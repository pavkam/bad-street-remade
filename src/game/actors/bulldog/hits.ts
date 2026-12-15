import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the bulldog's attacks reach and do. */
export const BULLDOG_HITS = {
  [InteractionId.BulldogBite]: hit(Impact.Combination, { height: -13, near: 7, far: 20 }, 3),
};
