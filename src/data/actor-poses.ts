import { EntityKind } from '../game/entities/kinds.js';

interface PoseSheet<Name extends string> {
  readonly frames: Readonly<Record<Name, number>>;
  readonly images: readonly string[];
}

// Each pose name is also its bitmap: `player/short-punch.bmp` holds the player's ShortPunch.
// Order within a sheet preserves the verified local pose identities, so never sort it.
function poseSheet<const Name extends string>(
  folder: string,
  poses: readonly Name[],
): PoseSheet<Name> {
  const frames = Object.fromEntries(poses.map((name, index) => [name, index])) as Record<
    Name,
    number
  >;

  return { frames, images: poses.map((name) => `${folder}/${poseFileName(name)}`) };
}

/** Kebab-case file name of a PascalCase pose name. */
function poseFileName(pose: string): string {
  return `${pose.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}.bmp`;
}

export const actorPoses = {
  [EntityKind.Player]: poseSheet('player', [
    'WalkWide',
    'WalkUpright',
    'WalkFrontFoot',
    'WalkBent',
    'Ready',
    'ShortPunch',
    'Crouch',
    'JumpTucked',
    'FlyingKick',
    'StrikeExtended',
    'StrikeRecoil',
    'StrikeRaised',
    'GrabOverhead',
    'LiftOverhead',
    'JumpRaised',
    'LeapBent',
    'KneeRaised',
    'BentForward',
    'SweepGuard',
    'FallingBack',
    'FallingSeated',
    'Grounded',
    'GuardBent',
    'Squat',
    'ThrowReach',
    'ThrowExtend',
    'Rising',
    'KneeDrive',
    'OverheadReach',
    'AirPunch',
    'SideKick',
    'AlternatePunch',
    'SweepTurn',
  ]),
  [EntityKind.Mafioso]: poseSheet('mafioso', [
    'WalkWide',
    'WalkUpright',
    'WalkStep',
    'KnifeForward',
    'KneeRaised',
    'Grounded',
    'FallingSeated',
    'BladeRaised',
    'Head',
    'KnifeLow',
    'KnifeRetracted',
    'BladeOverhead',
    'StrikeRecover',
    'CurledForward',
    'CurledSide',
    'CurledBack',
    'CurledLow',
  ]),
  [EntityKind.BasketBaller]: poseSheet('basket-baller', [
    'DribbleAtHip',
    'DribbleRaised',
    'DribbleMid',
    'DribbleLow',
    'Upright',
    'Grounded',
    'SideOn',
    'BallRaised',
    'Head',
    'RaisedKnee',
  ]),
  [EntityKind.MafiosoBlade]: poseSheet('mafioso-blade', ['Horizontal', 'Diagonal']),
  [EntityKind.Granny]: poseSheet('granny', [
    'WalkWide',
    'WalkUpright',
    'StepForward',
    'FeetTogether',
    'LeanForward',
    'Grounded',
    'Seated',
    'PurseRaised',
    'Head',
    'PurseDrawn',
    'Blank',
  ]),
  [EntityKind.Gorilla]: poseSheet('gorilla', [
    'KnuckleStand',
    'WalkBent',
    'WalkTall',
    'LeapTucked',
    'LeapExtended',
    'Grounded',
    'ArmDrawn',
    'ArmExtended',
    'Landing',
  ]),
  [EntityKind.Bulldog]: poseSheet('bulldog', [
    'SitWide',
    'SitUpright',
    'CrouchWide',
    'CrouchUpright',
    'Leap',
    'Grounded',
    'Bark',
    'CrouchTurn',
    'FaceFront',
    'Blank',
  ]),
  [EntityKind.KarateGuy]: poseSheet('karate-guy', [
    'RollSide',
    'RollTucked',
    'RollFront',
    'Blank',
    'Standing',
    'Grounded',
    'Followup',
    'Block',
    'Strike',
  ]),
  [EntityKind.GorillaAttack]: poseSheet('gorilla-attack', ['ArmFirst', 'ArmSecond', 'Banana']),
  [EntityKind.GrannyPurse]: poseSheet('granny-purse', ['Purse']),
  [EntityKind.KarateHands]: poseSheet('karate-hands', ['Diagonal', 'Horizontal']),
  [EntityKind.Basketball]: poseSheet('basketball', ['Ball']),
  [EntityKind.Fatty]: poseSheet('fatty', [
    'WalkWide',
    'WalkUpright',
    'WalkForward',
    'WalkBent',
    'StrikeReady',
    'Grounded',
    'BellyStrike',
  ]),
  [EntityKind.SpeechBubble]: poseSheet('speech-bubble', ['Exclamation', 'NiceDog', 'Brute']),
  [EntityKind.Motorcyclist]: poseSheet('motorcyclist', [
    'RideForward',
    'RideCrouched',
    'ImpactRaised',
    'ImpactRecoil',
    'Hidden',
  ]),
  [EntityKind.InvisibleScalper]: poseSheet('invisible-scalper', [
    'BlankA',
    'BlankB',
    'BlankC',
    'BlankD',
    'BlankE',
    'BlankF',
    'BlankG',
    'BlankH',
    'BlankI',
  ]),
  [EntityKind.FlyingHeart]: poseSheet('flying-heart', ['Winged', 'Heart']),
  [EntityKind.InvisibleProjectile]: poseSheet('invisible-projectile', ['Blank']),
  [EntityKind.Scalper]: poseSheet('scalper', [
    'WalkUpright',
    'WalkWide',
    'WalkForward',
    'OpenCoat',
  ]),
  [EntityKind.Bomb]: poseSheet('bomb', ['FuseFirst', 'FuseSecond', 'Explosion']),
} as const satisfies Record<EntityKind, PoseSheet<string>>;

export const spriteFiles = Object.values(actorPoses).flatMap((sheet) => sheet.images);
// The renderer uses a global image identity, while moves use a pose local to the actor.
export const firstSpriteFrames: number[] = [];
let nextFrame = 0;

for (const sheet of Object.values(actorPoses)) {
  firstSpriteFrames.push(nextFrame);
  nextFrame += sheet.images.length;
}
