// Poses the game gives a family as its own that the recordings know as a pose of another sheet. The
// original numbered poses by their place in one table laid end to end, and a part that reached a pose
// by the player's own pose number showed whatever sheet's pose that number landed on: the thrown purse
// showed the karate hands' blasts, the invisible projectile the scalper's pictures, the speech bubble
// the crouched rider, the flying heart's blast the invisible projectile's blank. The game now gives each
// family the pose it shows (same picture, same hurt box); the recordings and their pins still name the
// pose the number reached, and the stand-in is not a pose of the recorded tables.
import { actorPoses, sharedSheets } from '../../../dist/game/actors/sheets.js';
import { EntityKind } from '../../../dist/game/entities/kinds.js';
import { RECORDED_POSE_ORDER } from './pose-order.mjs';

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
  [`${EntityKind.FlyingHeart}/Burst`]: { kind: EntityKind.InvisibleProjectile, name: 'Hidden' },
  [`${EntityKind.SpeechBubble}/RiderCrouched`]: {
    kind: EntityKind.Motorcyclist,
    name: 'RideCrouched',
  },
};

/** The recorded pose a game pose stands for, or the pose itself (`{ kind, name }`). */
export function recordedIdentity({ kind, name }) {
  return STAND_INS[`${String(kind)}/${name}`] ?? { kind, name };
}

// Poses the recordings number that the game no longer has: the invisible scalper's last five blank
// frames. Nothing in the game or in the original shows them (docs/evidence/removed-actor-routines.md, "The
// invisible scalper's last five poses"), but they hold their places in the recorded order, so every
// later number stays what it was. Their geometry is as the game had it.
const BLANK = { image: 'blank', artScale: 1 };
const NO_PICTURE = { bearing: 0, width: 0, bottomInset: 0, height: 0 };
const removedPose = (hurt) => ({ ...BLANK, anchor: 48, hurt, drawn: NO_PICTURE });

const REMOVED_POSES = {
  [EntityKind.InvisibleScalper]: [
    ['BlankE', removedPose({ near: 10, far: 34, floor: 24, ceiling: 80 })],
    ['BlankF', removedPose({ near: 8, far: 26, floor: 28, ceiling: 80 })],
    ['BlankG', removedPose({ near: 16, far: 28, floor: 28, ceiling: 80 })],
    ['BlankH', removedPose({ near: 16, far: 28, floor: 28, ceiling: 80 })],
    ['BlankI', removedPose({ near: 14, far: 28, floor: 28, ceiling: 80 })],
  ],
};

// The fight cloud's four drawings are on a shared sheet in the game; the recordings count them as the
// mafioso's last four poses, after its own.
const CLOUD = sharedSheets.fightCloud.poses;
const SHARED_POSES = {
  [EntityKind.Mafioso]: [
    ['FightCloudLimbLeft', CLOUD.LimbLeft],
    ['FightCloudLimbBelow', CLOUD.LimbBelow],
    ['FightCloudLimbRight', CLOUD.LimbRight],
    ['FightCloudLimbTop', CLOUD.LimbTop],
  ],
};

/** The recordings gave a pose that draws nothing the 1 x 1 picture `blank`. */
function withRecordedImage(pose) {
  return pose.image === undefined ? { ...pose, image: BLANK.image } : pose;
}

/**
 * The poses of a sheet the recordings have: its poses but the stand-ins, the shared ones it borrowed, then
 * the removed ones. A pose, or a whole sheet, the game has gained since is not in the recordings: it is left
 * out, so that more may exist; a recorded pose the game lost or renamed is still missing from the result.
 */
export function recordedPoseEntries(kind, sheet) {
  const recorded = RECORDED_POSE_ORDER[kind] ?? [];

  return [
    ...Object.entries(sheet.poses)
      .filter(([name]) => !(`${String(kind)}/${name}` in STAND_INS))
      .map(([name, pose]) => [name, withRecordedImage(pose)]),
    ...(SHARED_POSES[kind] ?? []).map(([name, pose]) => [name, withRecordedImage(pose)]),
    ...(REMOVED_POSES[kind] ?? []),
  ].filter(([name]) => recorded.includes(name));
}

/** The `{ kind, name }` of a pose object no kind's sheet holds (a shared or a removed one), or undefined. */
export function extraIdentity(pose) {
  for (const [kind, extra] of [...Object.entries(SHARED_POSES), ...Object.entries(REMOVED_POSES)]) {
    const found = extra.find(([, candidate]) => candidate === pose);

    if (found !== undefined) {
      return { kind, name: found[0] };
    }
  }

  return undefined;
}

/** The pose object a recorded `{ kind, name }` stands for: the game's own, a shared one or the removed pose. */
export function recordedPose({ kind, name }) {
  return (
    [...(SHARED_POSES[kind] ?? []), ...(REMOVED_POSES[kind] ?? [])].find(
      ([extra]) => extra === name,
    )?.[1] ?? actorPoses[kind].poses[name]
  );
}

/** The same pose with the picture the recordings gave it (a pose that draws nothing had one). */
export function recordedSpritePose(identity) {
  return withRecordedImage(recordedPose(identity));
}
