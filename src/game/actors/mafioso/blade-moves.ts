import { InteractionId } from '../../../data/hits.js';
import { step } from '../../../data/actor-animations/frames.js';
import { mafiosoBladeSheet } from './poses.js';

const poses = mafiosoBladeSheet.frames;

const UPPER_CUT = { definition: InteractionId.BladeUpperCut, anchor: null } as const;
const LOWER_CUT = { definition: InteractionId.BladeLowerCut, anchor: null } as const;

/** How far back along the facing the blade jumps between the two halves of a crossing cut. */
const CROSSING_SHIFT = -80;

/** The mafioso's blade effects as named poses and hits. */
export const MAFIOSO_BLADE_MOVES = {
  /** Upper cut and lower cut one after the other. */
  doubleLinkedImpact: {
    upperCut: UPPER_CUT,
    upperFirst: step(poses.Horizontal),
    upperSecond: step(poses.Horizontal),
    lowerCut: LOWER_CUT,
    lowerFirst: step(poses.Diagonal),
    lowerSecond: step(poses.Diagonal),
  },
  upperLinkedImpact: {
    cut: UPPER_CUT,
    first: step(poses.Horizontal),
    second: step(poses.Horizontal),
  },
  lowerLinkedImpact: {
    cut: LOWER_CUT,
    first: step(poses.Diagonal),
    second: step(poses.Diagonal),
  },
  /** Cuts across the player, jumps back, turns round and cuts again. */
  crossingLinkedImpact: {
    upperCut: UPPER_CUT,
    lowerCut: LOWER_CUT,
    forwardUpper: step(poses.Horizontal),
    forwardLower: step(poses.Diagonal),
    jumpBack: CROSSING_SHIFT,
    returnLower: step(poses.Diagonal),
    returnUpper: step(poses.Horizontal),
  },
} as const;
