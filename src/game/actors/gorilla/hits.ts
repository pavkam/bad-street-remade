import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the gorilla's attacks reach and do. */
export const GORILLA_HITS = {
  [InteractionId.GorillaBanana]: hit(Impact.Combination, { height: -16, near: 0, far: 12 }, 2),
  [InteractionId.GorillaArms]: hit(Impact.Combination, { height: -15, near: 0, far: 17 }, 3),
};
