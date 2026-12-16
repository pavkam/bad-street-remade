import { InteractionId } from '../interactions.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { step } from '../shared/frames.js';

/** The moves of the projectiles that fly straight until they hit (the granny's purse, the invisible projectile). */
export const moves = {
  travelingImpact: {
    flight: step('thrownFirst', { speed: 18.0 }),
    hit: { definition: InteractionId.ThrownObjectHit, contactAhead: null },
    hitCue: SoundCueId.Silence,
    expireCue: SoundCueId.Silence,
  },
} as const;
