import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the karate's attacks reach and do. */
export const KARATE_HITS = {
  [InteractionId.KarateRoll]: hit(Impact.Lift, { height: -15, near: 5, far: 20 }, 2),
  [InteractionId.KarateDiagonalBlast]: hit(
    Impact.Combination,
    { height: -16, near: 0, far: 16 },
    2,
  ),
  [InteractionId.KarateHorizontalBlast]: hit(
    Impact.Combination,
    { height: -16, near: 0, far: 16 },
    1,
  ),
};
