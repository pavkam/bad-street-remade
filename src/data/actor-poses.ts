import { EntityKind } from '../game/entities/kinds.js';

interface PoseSheet<Name extends string> {
  readonly frames: Readonly<Record<Name, number>>;
  readonly images: readonly string[];
}

/**
 * Every actor sheet that takes part in the shared hit reactions (mafioso, basket baller, granny,
 * gorilla, bulldog, karate guy, fatty) must place its reaction poses at these slots. The shared
 * reactions in actor-animations/combat.ts name a slot by the part it plays in the reaction; the
 * sheet decides which drawing that is (tests/reaction-slots.test.mjs lists them per sheet).
 */
export const ReactionSlot = {
  /** Upright pose the actor starts from and returns to; also the first pose of the walk. */
  stance: 0,
  walkSecond: 1,
  walkThird: 2,
  /** Only the sheets that walk off with four poses (granny, basket baller) draw this one. */
  walkFourth: 3,
  /** Leaning back from a blow, ready to be knocked further. */
  recoil: 4,
  /** Lying flat on the ground. */
  grounded: 5,
  /** Reeling backwards while being pushed. */
  reel: 6,
  /** The head drawn alone, shown while an actor is thrown overhead. */
  head: 8,
  /** Doubling over from a body blow. */
  flinch: 9,
} as const;

/** Frame selectors from here up name a drawing on any sheet instead of one relative to the actor. */
export const FIRST_ABSOLUTE_SELECTOR = 90;
/** An absolute selector is the drawing's global image number plus this offset. */
export const ABSOLUTE_SELECTOR_OFFSET = 44;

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

/** The selector that shows `pose` of any sheet on any actor (for poses outside the actor's own sheet). */
export function absoluteSelector<Kind extends keyof typeof actorPoses>(
  kind: Kind,
  pose: keyof (typeof actorPoses)[Kind]['frames'],
): number {
  const local = (actorPoses[kind].frames as Record<string, number>)[pose as string];

  return (firstSpriteFrames[kind] ?? 0) + (local ?? 0) + ABSOLUTE_SELECTOR_OFFSET;
}
