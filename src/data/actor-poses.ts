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

// The names used by move authors and the individual BMPs share one declaration.
// Order within a sheet preserves the verified local pose identities.
function poseSheet<Name extends string>(
  folder: string,
  files: Record<Name, string>,
): PoseSheet<Name> {
  const names = Object.keys(files) as Name[];
  const frames = Object.fromEntries(names.map((name, index) => [name, index])) as Record<
    Name,
    number
  >;

  return { frames, images: names.map((name) => `${folder}/${files[name]}`) };
}

export const actorPoses = {
  [EntityKind.Player]: poseSheet('player', {
    WalkWide: 'player-00.bmp',
    WalkUpright: 'player-01.bmp',
    WalkFrontFoot: 'player-02.bmp',
    WalkBent: 'player-03.bmp',
    Ready: 'player-04.bmp',
    ShortPunch: 'player-05.bmp',
    Crouch: 'player-06.bmp',
    JumpTucked: 'player-07.bmp',
    FlyingKick: 'player-08.bmp',
    StrikeExtended: 'player-09.bmp',
    StrikeRecoil: 'player-10.bmp',
    StrikeRaised: 'player-11.bmp',
    GrabOverhead: 'player-12.bmp',
    LiftOverhead: 'player-13.bmp',
    JumpRaised: 'player-14.bmp',
    LeapBent: 'player-15.bmp',
    KneeRaised: 'player-16.bmp',
    BentForward: 'player-17.bmp',
    SweepGuard: 'player-18.bmp',
    FallingBack: 'player-19.bmp',
    FallingSeated: 'player-20.bmp',
    Grounded: 'player-21.bmp',
    GuardBent: 'player-22.bmp',
    Squat: 'player-23.bmp',
    ThrowReach: 'player-24.bmp',
    ThrowExtend: 'player-25.bmp',
    Rising: 'player-26.bmp',
    KneeDrive: 'player-27.bmp',
    OverheadReach: 'player-28.bmp',
    AirPunch: 'player-29.bmp',
    SideKick: 'player-30.bmp',
    AlternatePunch: 'player-31.bmp',
    SweepTurn: 'player-32.bmp',
  }),
  [EntityKind.Mafioso]: poseSheet('mafioso', {
    WalkWide: 'mafioso-00.bmp',
    WalkUpright: 'mafioso-01.bmp',
    WalkStep: 'mafioso-02.bmp',
    KnifeForward: 'mafioso-03.bmp',
    KneeRaised: 'mafioso-04.bmp',
    Grounded: 'mafioso-05.bmp',
    FallingSeated: 'mafioso-06.bmp',
    BladeRaised: 'mafioso-07.bmp',
    Head: 'mafioso-08.bmp',
    KnifeLow: 'mafioso-09.bmp',
    KnifeRetracted: 'mafioso-10.bmp',
    BladeOverhead: 'mafioso-11.bmp',
    StrikeRecover: 'mafioso-12.bmp',
    CurledForward: 'mafioso-13.bmp',
    CurledSide: 'mafioso-14.bmp',
    CurledBack: 'mafioso-15.bmp',
    CurledLow: 'mafioso-16.bmp',
  }),
  [EntityKind.BasketBaller]: poseSheet('basket-baller', {
    DribbleAtHip: 'basket-baller-00.bmp',
    DribbleRaised: 'basket-baller-01.bmp',
    DribbleMid: 'basket-baller-02.bmp',
    DribbleLow: 'basket-baller-03.bmp',
    Upright: 'basket-baller-04.bmp',
    Grounded: 'basket-baller-05.bmp',
    SideOn: 'basket-baller-06.bmp',
    BallRaised: 'basket-baller-07.bmp',
    Head: 'basket-baller-08.bmp',
    RaisedKnee: 'basket-baller-09.bmp',
  }),
  [EntityKind.MafiosoBlade]: poseSheet('mafioso-blade', {
    Horizontal: 'horizontal.bmp',
    Diagonal: 'diagonal.bmp',
  }),
  [EntityKind.Granny]: poseSheet('granny', {
    WalkWide: 'granny-00.bmp',
    WalkUpright: 'granny-01.bmp',
    StepForward: 'granny-02.bmp',
    FeetTogether: 'granny-03.bmp',
    LeanForward: 'granny-04.bmp',
    Grounded: 'granny-05.bmp',
    Seated: 'granny-06.bmp',
    PurseRaised: 'granny-07.bmp',
    Head: 'granny-08.bmp',
    PurseDrawn: 'granny-09.bmp',
    Blank: 'granny-10.bmp',
  }),
  [EntityKind.Gorilla]: poseSheet('gorilla', {
    KnuckleStand: 'gorilla-00.bmp',
    WalkBent: 'gorilla-01.bmp',
    WalkTall: 'gorilla-02.bmp',
    LeapTucked: 'gorilla-03.bmp',
    LeapExtended: 'gorilla-04.bmp',
    Grounded: 'gorilla-05.bmp',
    ArmDrawn: 'gorilla-06.bmp',
    ArmExtended: 'gorilla-07.bmp',
    Landing: 'gorilla-08.bmp',
  }),
  [EntityKind.Bulldog]: poseSheet('bulldog', {
    SitWide: 'bulldog-00.bmp',
    SitUpright: 'bulldog-01.bmp',
    CrouchWide: 'bulldog-02.bmp',
    CrouchUpright: 'bulldog-03.bmp',
    Leap: 'bulldog-04.bmp',
    Grounded: 'bulldog-05.bmp',
    Bark: 'bulldog-06.bmp',
    CrouchTurn: 'bulldog-07.bmp',
    FaceFront: 'bulldog-08.bmp',
    Blank: 'bulldog-09.bmp',
  }),
  [EntityKind.KarateGuy]: poseSheet('karate-guy', {
    RollSide: 'karate-guy-00.bmp',
    RollTucked: 'karate-guy-01.bmp',
    RollFront: 'karate-guy-02.bmp',
    Blank: 'karate-guy-03.bmp',
    Standing: 'karate-guy-04.bmp',
    Grounded: 'karate-guy-05.bmp',
    Followup: 'karate-guy-06.bmp',
    Block: 'karate-guy-07.bmp',
    Strike: 'karate-guy-08.bmp',
  }),
  [EntityKind.GorillaAttack]: poseSheet('gorilla-attack', {
    ArmFirst: 'arm-00.bmp',
    ArmSecond: 'arm-01.bmp',
    Banana: 'banana.bmp',
  }),
  [EntityKind.GrannyPurse]: poseSheet('granny-purse', {
    Purse: 'granny-purse-00.bmp',
  }),
  [EntityKind.KarateHands]: poseSheet('karate-hands', {
    Diagonal: 'karate-hands-00.bmp',
    Horizontal: 'karate-hands-01.bmp',
  }),
  [EntityKind.Basketball]: poseSheet('basketball', {
    Ball: 'basketball-00.bmp',
  }),
  [EntityKind.Fatty]: poseSheet('fatty', {
    WalkWide: 'fatty-00.bmp',
    WalkUpright: 'fatty-01.bmp',
    WalkForward: 'fatty-02.bmp',
    WalkBent: 'fatty-03.bmp',
    StrikeReady: 'fatty-04.bmp',
    Grounded: 'fatty-05.bmp',
    BellyStrike: 'fatty-06.bmp',
  }),
  [EntityKind.SpeechBubble]: poseSheet('speech-bubble', {
    Exclamation: 'exclamation.bmp',
    NiceDog: 'nice-dog.bmp',
    Brute: 'brute.bmp',
  }),
  [EntityKind.Motorcyclist]: poseSheet('motorcyclist', {
    RideForward: 'motorcyclist-00.bmp',
    RideCrouched: 'motorcyclist-01.bmp',
    ImpactRaised: 'motorcyclist-02.bmp',
    ImpactRecoil: 'motorcyclist-03.bmp',
    Hidden: 'hidden.bmp',
  }),
  [EntityKind.InvisibleScalper]: poseSheet('invisible-scalper', {
    BlankA: 'invisible-scalper-00.bmp',
    BlankB: 'invisible-scalper-01.bmp',
    BlankC: 'invisible-scalper-02.bmp',
    BlankD: 'invisible-scalper-03.bmp',
    BlankE: 'invisible-scalper-04.bmp',
    BlankF: 'invisible-scalper-05.bmp',
    BlankG: 'invisible-scalper-06.bmp',
    BlankH: 'invisible-scalper-07.bmp',
    BlankI: 'invisible-scalper-08.bmp',
  }),
  [EntityKind.FlyingHeart]: poseSheet('flying-heart', {
    Winged: 'flying-heart-00.bmp',
    Heart: 'flying-heart-01.bmp',
  }),
  [EntityKind.InvisibleProjectile]: poseSheet('invisible-projectile', {
    Blank: 'invisible-projectile-00.bmp',
  }),
  [EntityKind.Scalper]: poseSheet('scalper', {
    WalkUpright: 'scalper-00.bmp',
    WalkWide: 'scalper-01.bmp',
    WalkForward: 'scalper-02.bmp',
    OpenCoat: 'scalper-03.bmp',
  }),
  [EntityKind.Bomb]: poseSheet('bomb', {
    FuseFirst: 'bomb-00.bmp',
    FuseSecond: 'bomb-01.bmp',
    Explosion: 'explosion.bmp',
  }),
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
