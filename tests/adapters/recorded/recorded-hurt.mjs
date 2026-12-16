// The hurt box the game hits poses 128 to 141 by is the box of the pose 128 lower (the original
// doubles the number in one byte before indexing the table), so each now states that box as its own.
// The tables were recorded with the boxes the original authored for those poses, which no code read;
// this puts them back for the pins, keyed by the sheet's folder and the pose's name.
import { recordedPoseName } from './pose-order.mjs';

const RECORDED_UNREAD_HURT = {
  'invisible-scalper/BlankF': { near: 5, far: 17, floor: 12, ceiling: 20 },
  'invisible-scalper/BlankG': { near: 5, far: 17, floor: 12, ceiling: 40 },
  'invisible-scalper/BlankH': { near: 5, far: 17, floor: 12, ceiling: 40 },
  'invisible-scalper/BlankI': { near: 5, far: 17, floor: 12, ceiling: 40 },
  'flying-heart/Winged': { near: 128, far: 128, floor: 127, ceiling: 127 },
  'flying-heart/Heart': { near: 128, far: 128, floor: 127, ceiling: 127 },
  'invisible-projectile/Blank': { near: 128, far: 128, floor: 127, ceiling: 127 },
  'scalper/WalkUpright': { near: 128, far: 128, floor: 127, ceiling: 127 },
  'scalper/WalkWide': { near: 128, far: 128, floor: 127, ceiling: 127 },
  'scalper/WalkForward': { near: 128, far: 128, floor: 127, ceiling: 127 },
  'scalper/OpenCoat': { near: 128, far: 128, floor: 127, ceiling: 127 },
  'bomb/FuseFirst': { near: 6, far: 6, floor: 0, ceiling: 20 },
  'bomb/FuseSecond': { near: 6, far: 6, floor: 0, ceiling: 20 },
  'bomb/Explosion': { near: 6, far: 6, floor: 0, ceiling: 20 },
};

export const RECORDED_UNINITIALIZED_HURT = { near: 12, far: 20, floor: 25, ceiling: 30 };

const UNITS_PER_RECORDED_PIXEL = 2;
const half = (units) => units / UNITS_PER_RECORDED_PIXEL;

/**
 * A pose's geometry as the tables recorded it, in the original's units: screen pixels across and
 * rows up (a pose holds world units and says its resolution). The picture's own lines (bottom inset,
 * height) were already lines. A pose drawn at artScale 2 or more is recorded as its shipped-size
 * equivalent, which is what the world units say.
 */
export function inRecordedUnits(pose) {
  const { artScale, ...rest } = pose;

  void artScale;

  return {
    ...rest,
    anchor: half(pose.anchor),
    hurt: {
      near: half(pose.hurt.near),
      far: half(pose.hurt.far),
      floor: half(pose.hurt.floor),
      ceiling: half(pose.hurt.ceiling),
    },
    drawn: { ...pose.drawn, bearing: half(pose.drawn.bearing), width: half(pose.drawn.width) },
  };
}

/** The pose as the tables recorded it: with the hurt box authored for it, not the one it is hit by. */
export function recordedHurt(sheet, name, pose) {
  const hurt = RECORDED_UNREAD_HURT[`${sheet.folder}/${recordedPoseName(sheet.folder, name)}`];
  const recorded = inRecordedUnits(pose);

  return hurt === undefined ? recorded : { ...recorded, hurt };
}
