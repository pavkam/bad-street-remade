// The hurt box the game hits poses 128 to 141 by is the box of the pose 128 lower (the original
// doubles the number in one byte before indexing the table), so each now states that box as its own.
// The tables were recorded with the boxes the original authored for those poses, which no code read;
// this puts them back for the pins, keyed by the sheet's folder and the pose's name.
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

/** The pose as the tables recorded it: with the hurt box authored for it, not the one it is hit by. */
export function recordedHurt(sheet, name, pose) {
  const hurt = RECORDED_UNREAD_HURT[`${sheet.folder}/${name}`];

  return hurt === undefined ? pose : { ...pose, hurt };
}
