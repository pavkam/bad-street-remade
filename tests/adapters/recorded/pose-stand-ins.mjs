// Poses the game gives a family as its own that the recordings know as a pose of another sheet. The
// original numbered poses by their place in one table laid end to end, and a part that reached a pose
// by the player's own pose number showed whatever sheet's pose that number landed on: the thrown purse
// showed the karate hands' blasts, the invisible projectile the scalper's pictures, the speech bubble
// the crouched rider, the flying heart's blast the invisible projectile's blank. The game now gives each
// family the pose it shows (same picture, same hurt box); the recordings and their pins still name the
// pose the number reached, and the stand-in is not a pose of the recorded tables.
import { EntityKind } from '../../../dist/game/entities/kinds.js';

const STAND_INS = {
  [`${EntityKind.GrannyPurse}/BlastDiagonal`]: { kind: EntityKind.KarateHands, name: 'Diagonal' },
  [`${EntityKind.GrannyPurse}/BlastHorizontal`]: {
    kind: EntityKind.KarateHands,
    name: 'Horizontal',
  },
  [`${EntityKind.InvisibleProjectile}/ScalperUpright`]: {
    kind: EntityKind.Scalper,
    name: 'WalkUpright',
  },
  [`${EntityKind.InvisibleProjectile}/ScalperWide`]: { kind: EntityKind.Scalper, name: 'WalkWide' },
  [`${EntityKind.FlyingHeart}/Burst`]: { kind: EntityKind.InvisibleProjectile, name: 'Blank' },
  [`${EntityKind.SpeechBubble}/RiderCrouched`]: {
    kind: EntityKind.Motorcyclist,
    name: 'RideCrouched',
  },
};

/** The recorded pose a game pose stands for, or the pose itself (`{ kind, name }`). */
export function recordedIdentity({ kind, name }) {
  return STAND_INS[`${String(kind)}/${name}`] ?? { kind, name };
}

/** The poses of a sheet the recordings have: every pose but the stand-ins, in the sheet's order. */
export function recordedPoseEntries(kind, sheet) {
  return Object.entries(sheet.poses).filter(([name]) => !(`${String(kind)}/${name}` in STAND_INS));
}
