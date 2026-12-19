import { body, Span } from './bodies.js';
import { type PoseDraft, poseSheet } from './pose-sheet.js';

/** The body of the cloud: from the ground to its full height. */
const CLOUD_BAND = { floor: 0, ceiling: 82 } as const;

/** What the four drawings share: the cloud's body and where its picture stands on the ground. */
const CLOUD: PoseDraft = { anchor: 72, hurt: body(Span.broad, CLOUD_BAND), bottomInset: 2 };

/**
 * The fight cloud two brawlers vanish in, with a limb sticking out of it on one side. Every fighter
 * that is thrown shows these four drawings in turn, so they belong to no kind's sheet.
 */
export const fightCloudSheet = poseSheet('fight-cloud', {
  LimbOutLeft: { frames: ['fist-left-of-cloud'], ...CLOUD, bearing: 2 },
  LimbOutBelow: { frames: ['heel-below-cloud'], ...CLOUD, bearing: 8 },
  LimbOutRight: { frames: ['heel-right-of-cloud'], ...CLOUD, bearing: 14 },
  LimbOutAbove: { frames: ['fist-above-cloud'], ...CLOUD, bearing: 4 },
});
