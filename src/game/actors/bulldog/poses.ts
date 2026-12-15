import { EntityKind } from '../../entities/kinds.js';
import { BLANK_PICTURE, type PoseDraft, poseSheet } from '../shared/pose-sheet.js';

/** Every bulldog pose is hit in the same place; only the drawing differs. */
const BODY = {
  anchor: 24,
  hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
} as const;

/** A bulldog pose whose picture starts `bearing` in from the origin; its size is the bitmap's. */
function bulldogPose(drawing: Pick<PoseDraft, 'bearing' | 'picture'>): PoseDraft {
  return { ...BODY, ...drawing };
}

/** The bulldog's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'bulldog',
  {
    SitWide: bulldogPose({ bearing: 2 }),
    SitUpright: bulldogPose({ bearing: 3 }),
    CrouchWide: bulldogPose({ bearing: 2, picture: 'SitWide' }),
    CrouchUpright: bulldogPose({ bearing: 3, picture: 'SitUpright' }),
    Leap: bulldogPose({ bearing: 2 }),
    Grounded: bulldogPose({ bearing: 1 }),
    Bark: bulldogPose({ bearing: 3 }),
    CrouchTurn: bulldogPose({ bearing: 2 }),
    FaceFront: bulldogPose({ bearing: 2 }),
    Blank: bulldogPose({ picture: BLANK_PICTURE }),
  },
  {
    stance: 'SitWide',
    walkSecond: 'SitUpright',
    walkThird: 'CrouchWide',
    recoil: 'Leap',
    grounded: 'Grounded',
    reel: 'Bark',
    head: 'FaceFront',
    flinch: 'Blank',
  },
);

export const poses = { [EntityKind.Bulldog]: sheet };
