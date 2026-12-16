import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the karate's attacks reach and do. */
export const hits = {
  [InteractionId.Roll]: hit(Impact.Lift, { height: 30, near: 10, far: 40, damage: 2 }),
  [InteractionId.DiagonalBlast]: hit(Impact.Combination, {
    height: 32,
    near: 0,
    far: 32,
    damage: 2,
  }),
  [InteractionId.HorizontalBlast]: hit(Impact.Combination, {
    height: 32,
    near: 0,
    far: 32,
    damage: 1,
  }),
};
