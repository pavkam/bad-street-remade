import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the motorcyclist's attacks reach and do. */
export const hits = {
  [InteractionId.RidingMotorcyclist]: hit(Impact.Knockdown, { height: -32, near: 60, far: 116 }),
};
