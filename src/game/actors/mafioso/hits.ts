import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the mafioso's attacks reach and do. */
export const hits = {
  [InteractionId.BladeUpperCut]: hit(Impact.Combination, {
    height: 40,
    near: -20,
    far: 30,
    damage: 1,
  }),
  [InteractionId.BladeLowerCut]: hit(Impact.Combination, {
    height: 32,
    near: -20,
    far: 30,
    damage: 2,
  }),
  [InteractionId.OuterStrike]: hit(Impact.Combination, {
    height: 86,
    near: 30,
    far: 60,
    damage: 1,
  }),
};
