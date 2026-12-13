import { InteractionId } from '../entities.js';
import { MafiosoBladeImage } from '../sprite-frames.js';
import { pose } from './frames.js';

const UPPER_CUT = { definition: InteractionId.BladeUpperCut, anchor: null } as const;
const LOWER_CUT = { definition: InteractionId.BladeLowerCut, anchor: null } as const;

/** How far back along the facing the blade jumps between the two halves of a crossing cut. */
const CROSSING_SHIFT = -80;

/** The mafioso's blade effects as named poses and hits. */
export const MAFIOSO_BLADE_MOVES = {
  /** Upper cut and lower cut one after the other. */
  doubleLinkedImpact: {
    upperCut: UPPER_CUT,
    upperFirst: pose(MafiosoBladeImage.Horizontal, 1),
    upperSecond: pose(MafiosoBladeImage.Horizontal, 1),
    lowerCut: LOWER_CUT,
    lowerFirst: pose(MafiosoBladeImage.Diagonal, 1),
    lowerSecond: pose(MafiosoBladeImage.Diagonal, 1),
  },
  upperLinkedImpact: {
    cut: UPPER_CUT,
    first: pose(MafiosoBladeImage.Horizontal, 1),
    second: pose(MafiosoBladeImage.Horizontal, 1),
  },
  lowerLinkedImpact: {
    cut: LOWER_CUT,
    first: pose(MafiosoBladeImage.Diagonal, 1),
    second: pose(MafiosoBladeImage.Diagonal, 1),
  },
  /** Cuts across the player, jumps back, turns round and cuts again. */
  crossingLinkedImpact: {
    upperCut: UPPER_CUT,
    lowerCut: LOWER_CUT,
    forwardUpper: pose(MafiosoBladeImage.Horizontal, 1),
    forwardLower: pose(MafiosoBladeImage.Diagonal, 1),
    jumpBack: CROSSING_SHIFT,
    returnLower: pose(MafiosoBladeImage.Diagonal, 1),
    returnUpper: pose(MafiosoBladeImage.Horizontal, 1),
  },
} as const;
