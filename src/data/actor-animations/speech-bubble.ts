import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { displaced } from './frames.js';

const poses = actorPoses[EntityKind.SpeechBubble].frames;

/** Each bubble rises a little every update (negative steps are upward) and is shown for a fixed time. */
export const SPEECH_BUBBLE_MOVES = {
  showNiceDogBubble: {
    drift: displaced(poses.NiceDog, 2, -1),
  },
  showBruteBubble: {
    drift: displaced(poses.Brute, 1, -2, 'stop'),
  },
  showExclamationBubble: {
    pop: displaced(poses.Exclamation, 4, -2, 'stop'),
  },
} as const;
