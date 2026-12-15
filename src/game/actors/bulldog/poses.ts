import { EntityKind } from '../../entities/kinds.js';
import { type PoseGeometry, poseSheet } from '../../../data/poses/sheet.js';

/** Every bulldog pose is hit in the same place; only the drawing differs. */
const BODY = {
  anchor: 24,
  hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
} as const;

/** A pose with the bulldog's body and a drawing that starts `bearing` in, `width` wide, `height` high. */
function bulldogPose(bearing: number, width: number, height: number): PoseGeometry {
  return { ...BODY, drawn: { bearing, width, bottomInset: 0, height } };
}

/** The bulldog's poses, in the order its sprite sheet holds them (never sort it). */
export const bulldogSheet = poseSheet('bulldog', {
  SitWide: bulldogPose(2, 22, 40),
  SitUpright: bulldogPose(3, 21, 42),
  CrouchWide: bulldogPose(2, 22, 40),
  CrouchUpright: bulldogPose(3, 21, 42),
  Leap: bulldogPose(2, 22, 54),
  Grounded: bulldogPose(1, 23, 30),
  Bark: bulldogPose(3, 21, 42),
  CrouchTurn: bulldogPose(2, 22, 42),
  FaceFront: bulldogPose(2, 22, 42),
  Blank: bulldogPose(0, 0, 0),
});

export const bulldogPoses = { [EntityKind.Bulldog]: bulldogSheet };
