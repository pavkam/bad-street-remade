import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the props's attacks reach and do. */
export const PROPS_HITS = {
  [InteractionId.ThrownObjectHit]: hit(Impact.Combination, { height: -16, near: 5, far: 20 }, 2),
  [InteractionId.Pickup]: hit(Impact.Airborne, { height: -10, near: 0, far: 16 }),
};
