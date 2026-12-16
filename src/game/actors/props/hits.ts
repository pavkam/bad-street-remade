import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the props's attacks reach and do. */
export const hits = {
  [InteractionId.ThrownObjectHit]: hit(Impact.Combination, {
    height: 32,
    near: 10,
    far: 40,
    damage: 2,
  }),
  [InteractionId.Pickup]: hit(Impact.Airborne, { height: 20, near: 0, far: 32 }),
};
