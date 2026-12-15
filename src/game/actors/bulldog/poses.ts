import { EntityKind } from '../../entities/kinds.js';
import { Band, body, Span } from '../shared/bodies.js';
import { BLANK_PICTURE, type PoseDraft, poseSheet } from '../shared/pose-sheet.js';

/** Every bulldog pose is hit in the same place; only the drawing differs. */
const BODY = {
  anchor: 48,
  hurt: body(Span.broad, Band.low),
} as const;

/** A bulldog pose whose picture starts `bearing` in from the origin; its size is the bitmap's. */
function bulldogPose(drawing: Pick<PoseDraft, 'bearing' | 'picture'>): PoseDraft {
  return { ...BODY, ...drawing };
}

/** The bulldog's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'bulldog',
  {
    SitWide: bulldogPose({ bearing: 4 }),
    SitUpright: bulldogPose({ bearing: 6 }),
    CrouchWide: bulldogPose({ bearing: 4, picture: 'SitWide' }),
    CrouchUpright: bulldogPose({ bearing: 6, picture: 'SitUpright' }),
    Leap: bulldogPose({ bearing: 4 }),
    Grounded: bulldogPose({ bearing: 2 }),
    Bark: bulldogPose({ bearing: 6 }),
    CrouchTurn: bulldogPose({ bearing: 4 }),
    FaceFront: bulldogPose({ bearing: 4 }),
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
