import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the player's attacks reach and do. */
export const hits = {
  [InteractionId.Knockdown]: hit(Impact.Knockdown, { height: -56, near: 48, far: 88 }),
  [InteractionId.Linked]: hit(Impact.Linked, { height: -62, near: 50, far: 90 }),
  [InteractionId.Airborne]: hit(Impact.Airborne, { height: -62, near: 50, far: 90 }),
  [InteractionId.Lift]: hit(Impact.Lift, { height: -62, near: 50, far: 90 }),
  [InteractionId.Combination]: hit(Impact.Combination, { height: -62, near: 50, far: 90 }),
  [InteractionId.Light]: hit(Impact.Light, { height: -70, near: 30, far: 100 }),
  [InteractionId.Stagger]: hit(Impact.Stagger, { height: -56, near: 48, far: 88 }),
  [InteractionId.Knockback]: hit(Impact.Knockback, { height: -26, near: 30, far: 80 }),
  [InteractionId.Forward]: hit(Impact.Forward, { height: -56, near: 46, far: 86 }),
  [InteractionId.Upper]: hit(Impact.Upper, { height: -48, near: 46, far: 86 }),
  [InteractionId.HeldStrike]: hit(Impact.HeldStrike, { height: -62, near: 50, far: 90 }),
  [InteractionId.Low]: hit(Impact.Low, { height: -54, near: 32, far: 60 }),
  [InteractionId.Guard]: hit(Impact.Guard, { height: -30, near: 26, far: 66 }),
  [InteractionId.Transform]: hit(Impact.Transform, { height: -62, near: 50, far: 90 }),
};
