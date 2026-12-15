import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the player's attacks reach and do. */
export const PLAYER_HITS = {
  [InteractionId.Knockdown]: hit(Impact.Knockdown, { height: -28, near: 24, far: 44 }),
  [InteractionId.Linked]: hit(Impact.Linked, { height: -31, near: 25, far: 45 }),
  [InteractionId.Airborne]: hit(Impact.Airborne, { height: -31, near: 25, far: 45 }),
  [InteractionId.Lift]: hit(Impact.Lift, { height: -31, near: 25, far: 45 }),
  [InteractionId.Combination]: hit(Impact.Combination, { height: -31, near: 25, far: 45 }),
  [InteractionId.Light]: hit(Impact.Light, { height: -35, near: 15, far: 50 }),
  [InteractionId.Stagger]: hit(Impact.Stagger, { height: -28, near: 24, far: 44 }),
  [InteractionId.Knockback]: hit(Impact.Knockback, { height: -13, near: 15, far: 40 }),
  [InteractionId.Forward]: hit(Impact.Forward, { height: -28, near: 23, far: 43 }),
  [InteractionId.Upper]: hit(Impact.Upper, { height: -24, near: 23, far: 43 }),
  [InteractionId.HeldStrike]: hit(Impact.HeldStrike, { height: -31, near: 25, far: 45 }),
  [InteractionId.Low]: hit(Impact.Low, { height: -27, near: 16, far: 30 }),
  [InteractionId.Guard]: hit(Impact.Guard, { height: -15, near: 13, far: 33 }),
  [InteractionId.Transform]: hit(Impact.Transform, { height: -31, near: 25, far: 45 }),
};
