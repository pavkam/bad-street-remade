import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the basket baller's attacks reach and do. */
export const BASKET_BALLER_HITS = {
  [InteractionId.Basketball]: hit(Impact.Combination, { height: -15, near: 0, far: 16 }, 4),
};
