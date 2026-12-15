import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the mafioso's attacks reach and do. */
export const MAFIOSO_HITS = {
  [InteractionId.BladeUpperCut]: hit(Impact.Combination, { height: -20, near: -10, far: 15 }, 1),
  [InteractionId.BladeLowerCut]: hit(Impact.Combination, { height: -16, near: -10, far: 15 }, 2),
  [InteractionId.MafiosoOuterStrike]: hit(
    Impact.Combination,
    { height: -43, near: 15, far: 30 },
    1,
  ),
};
