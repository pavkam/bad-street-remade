import { Impact } from '../action.js';
import { hit, InteractionId } from '../interactions.js';

/** What the fatty's attacks reach and do. */
export const hits = {
  [InteractionId.Belly]: hit(Impact.Linked, { height: -20, near: 12, far: 25 }),
};
