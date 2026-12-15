import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the motorcyclist's attacks reach and do. */
export const hits = {
  [InteractionId.RidingMotorcyclist]: hit(Impact.Knockdown, { height: -16, near: 30, far: 58 }),
};
