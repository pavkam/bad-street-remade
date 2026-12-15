import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the motorcyclist's attacks reach and do. */
export const MOTORCYCLIST_HITS = {
  [InteractionId.RidingMotorcyclist]: hit(Impact.Knockdown, { height: -16, near: 30, far: 58 }),
};
