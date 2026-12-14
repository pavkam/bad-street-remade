import { EntityKind } from '../game/entities/kinds.js';

/**
 * Where a pose's picture and its body are, relative to the actor. Distances are in screen
 * pixels (one pixel is two scene units) unless noted.
 */
export interface PoseGeometry {
  /**
   * Distance from the picture's left edge to the actor's origin when the pose faces right. Facing
   * left moves the origin to the mirrored point, a shift of the artwork width minus this.
   */
  readonly anchor: number;
  /**
   * Where the pose can be hit, as distances from the origin along the facing direction
   * (`near` to `far`) and as heights above the ground line in scene units (`floor` to
   * `ceiling`).
   */
  readonly hurt: {
    readonly near: number;
    readonly far: number;
    readonly floor: number;
    readonly ceiling: number;
  };
  /**
   * The picture's extent, used to place it and to repaint what it covered. The width is the
   * bitmap's width and the height twice its rows (tests/actor-poses.test.mjs checks every pose
   * against its bitmap and lists the blank and verified exceptions); the tables are built before
   * any bitmap is decoded, so they state the numbers.
   */
  readonly drawn: {
    /** Gap from the origin to the picture's near edge when facing right. */
    readonly bearing: number;
    readonly width: number;
    /** Rows between the actor's ground line and the picture's lowest row. */
    readonly bottomInset: number;
    readonly height: number;
  };
}

/** One pose: the bitmap that draws it and where its picture and body are. */
export interface Pose extends PoseGeometry {
  /** The bitmap under `assets/graphics/sprites`, named after the pose. */
  readonly image: string;
}

interface PoseSheet<Name extends string> {
  readonly poses: Readonly<Record<Name, Pose>>;
  /** Each pose's number local to the sheet: its position in `poses`, which is the order authored. */
  readonly frames: Readonly<Record<Name, number>>;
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

// Each pose name is also its bitmap: `player/short-punch.bmp` holds the player's ShortPunch.
// Order within a sheet preserves the verified local pose identities, so never sort it.
function poseSheet<const Name extends string>(
  folder: string,
  poses: Readonly<Record<Name, PoseGeometry>>,
): PoseSheet<Name> {
  const names = Object.keys(poses) as Name[];
  const frames = Object.fromEntries(names.map((name, index) => [name, index])) as Record<
    Name,
    number
  >;
  const records = Object.fromEntries(
    names.map((name) => [name, { image: `${folder}/${poseFileName(name)}`, ...poses[name] }]),
  ) as Record<Name, Pose>;

  return { poses: records, frames };
}

/** Kebab-case file name of a PascalCase pose name. */
function poseFileName(pose: string): string {
  return `${pose.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}.bmp`;
}

export const actorPoses = {
  [EntityKind.Player]: poseSheet('player', {
    WalkWide: {
      anchor: 22,
      hurt: { near: 4, far: 13, floor: 14, ceiling: 40 },
      drawn: { bearing: 0, width: 21, bottomInset: 0, height: 84 },
    },
    WalkUpright: {
      anchor: 22,
      hurt: { near: 8, far: 14, floor: 14, ceiling: 40 },
      drawn: { bearing: 4, width: 16, bottomInset: 0, height: 84 },
    },
    WalkFrontFoot: {
      anchor: 22,
      hurt: { near: 8, far: 14, floor: 14, ceiling: 40 },
      drawn: { bearing: 1, width: 23, bottomInset: 0, height: 84 },
    },
    WalkBent: {
      anchor: 22,
      hurt: { near: 7, far: 14, floor: 14, ceiling: 40 },
      drawn: { bearing: 4, width: 16, bottomInset: 0, height: 84 },
    },
    Ready: {
      anchor: 26,
      hurt: { near: 9, far: 16, floor: 14, ceiling: 40 },
      drawn: { bearing: 2, width: 20, bottomInset: 0, height: 84 },
    },
    ShortPunch: {
      anchor: 26,
      hurt: { near: 9, far: 17, floor: 14, ceiling: 39 },
      drawn: { bearing: 0, width: 36, bottomInset: 0, height: 82 },
    },
    Crouch: {
      anchor: 24,
      hurt: { near: 3, far: 21, floor: 3, ceiling: 18 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
    },
    JumpTucked: {
      anchor: 24,
      hurt: { near: 7, far: 16, floor: 38, ceiling: 58 },
      drawn: { bearing: 0, width: 24, bottomInset: 52, height: 74 },
    },
    FlyingKick: {
      anchor: 18,
      hurt: { near: 4, far: 13, floor: 37, ceiling: 61 },
      drawn: { bearing: 0, width: 36, bottomInset: 56, height: 70 },
    },
    StrikeExtended: {
      anchor: 26,
      hurt: { near: 10, far: 17, floor: 14, ceiling: 39 },
      drawn: { bearing: 0, width: 36, bottomInset: 0, height: 82 },
    },
    StrikeRecoil: {
      anchor: 36,
      hurt: { near: 3, far: 11, floor: 14, ceiling: 36 },
      drawn: { bearing: 0, width: 29, bottomInset: 0, height: 78 },
    },
    StrikeRaised: {
      anchor: 18,
      hurt: { near: 7, far: 14, floor: 14, ceiling: 39 },
      drawn: { bearing: 0, width: 19, bottomInset: 0, height: 84 },
    },
    GrabOverhead: {
      anchor: 18,
      hurt: { near: 5, far: 12, floor: 14, ceiling: 39 },
      drawn: { bearing: 0, width: 20, bottomInset: 0, height: 106 },
    },
    LiftOverhead: {
      anchor: 18,
      hurt: { near: 5, far: 12, floor: 14, ceiling: 39 },
      drawn: { bearing: 0, width: 20, bottomInset: 0, height: 106 },
    },
    JumpRaised: {
      anchor: 16,
      hurt: { near: 3, far: 10, floor: 16, ceiling: 39 },
      drawn: { bearing: 0, width: 24, bottomInset: 10, height: 74 },
    },
    LeapBent: {
      anchor: 20,
      hurt: { near: 5, far: 12, floor: 16, ceiling: 35 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 80 },
    },
    KneeRaised: {
      anchor: 22,
      hurt: { near: 3, far: 10, floor: 16, ceiling: 38 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 84 },
    },
    BentForward: {
      anchor: 26,
      hurt: { near: 7, far: 13, floor: 14, ceiling: 32 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 74 },
    },
    SweepGuard: {
      anchor: 18,
      hurt: { near: 4, far: 16, floor: 14, ceiling: 36 },
      drawn: { bearing: 0, width: 21, bottomInset: 0, height: 84 },
    },
    FallingBack: {
      anchor: 18,
      hurt: { near: 4, far: 12, floor: 14, ceiling: 35 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 78 },
    },
    FallingSeated: {
      anchor: 22,
      hurt: { near: 6, far: 14, floor: 14, ceiling: 34 },
      drawn: { bearing: 0, width: 23, bottomInset: 0, height: 76 },
    },
    Grounded: {
      anchor: 26,
      hurt: { near: 5, far: 18, floor: 3, ceiling: 11 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 26 },
    },
    GuardBent: {
      anchor: 36,
      hurt: { near: 19, far: 28, floor: 14, ceiling: 36 },
      drawn: { bearing: 13, width: 22, bottomInset: 0, height: 78 },
    },
    Squat: {
      anchor: 20,
      hurt: { near: 3, far: 11, floor: 15, ceiling: 35 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 76 },
    },
    ThrowReach: {
      anchor: 24,
      hurt: { near: 5, far: 16, floor: 12, ceiling: 29 },
      drawn: { bearing: 0, width: 31, bottomInset: 0, height: 64 },
    },
    ThrowExtend: {
      anchor: 24,
      hurt: { near: 5, far: 16, floor: 12, ceiling: 29 },
      drawn: { bearing: 0, width: 33, bottomInset: 0, height: 64 },
    },
    Rising: {
      anchor: 32,
      hurt: { near: 13, far: 23, floor: 14, ceiling: 39 },
      drawn: { bearing: 3, width: 21, bottomInset: 0, height: 84 },
    },
    KneeDrive: {
      anchor: 26,
      hurt: { near: 10, far: 16, floor: 14, ceiling: 38 },
      drawn: { bearing: 0, width: 35, bottomInset: 0, height: 82 },
    },
    OverheadReach: {
      anchor: 36,
      hurt: { near: 14, far: 20, floor: 14, ceiling: 38 },
      drawn: { bearing: 0, width: 23, bottomInset: 0, height: 108 },
    },
    AirPunch: {
      anchor: 24,
      hurt: { near: 5, far: 12, floor: 16, ceiling: 38 },
      drawn: { bearing: 0, width: 34, bottomInset: 0, height: 84 },
    },
    SideKick: {
      anchor: 18,
      hurt: { near: 7, far: 15, floor: 16, ceiling: 37 },
      drawn: { bearing: 0, width: 36, bottomInset: 0, height: 78 },
    },
    AlternatePunch: {
      anchor: 28,
      hurt: { near: 9, far: 15, floor: 16, ceiling: 23 },
      drawn: { bearing: 2, width: 33, bottomInset: 0, height: 82 },
    },
    SweepTurn: {
      anchor: 16,
      hurt: { near: 3, far: 10, floor: 15, ceiling: 37 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 72 },
    },
  }),
  [EntityKind.Mafioso]: poseSheet('mafioso', {
    WalkWide: {
      anchor: 20,
      hurt: { near: 6, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 21, bottomInset: 0, height: 82 },
    },
    WalkUpright: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 1, width: 16, bottomInset: 0, height: 84 },
    },
    WalkStep: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 1, width: 20, bottomInset: 0, height: 84 },
    },
    KnifeForward: {
      anchor: 20,
      hurt: { near: 4, far: 11, floor: 12, ceiling: 36 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 76 },
    },
    KneeRaised: {
      anchor: 24,
      hurt: { near: 10, far: 19, floor: 12, ceiling: 37 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 76 },
    },
    Grounded: {
      anchor: 24,
      hurt: { near: 4, far: 19, floor: 2, ceiling: 13 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 28 },
    },
    FallingSeated: {
      anchor: 18,
      hurt: { near: 5, far: 12, floor: 12, ceiling: 37 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 76 },
    },
    BladeRaised: {
      anchor: 20,
      hurt: { near: 5, far: 12, floor: 12, ceiling: 37 },
      drawn: { bearing: 0, width: 23, bottomInset: 0, height: 84 },
    },
    Head: {
      anchor: 20,
      hurt: { near: 3, far: 10, floor: 2, ceiling: 16 },
      drawn: { bearing: 0, width: 12, bottomInset: 0, height: 34 },
    },
    KnifeLow: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 21, bottomInset: 0, height: 82 },
    },
    KnifeRetracted: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 76 },
    },
    BladeOverhead: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 21, bottomInset: 0, height: 82 },
    },
    StrikeRecover: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 2, width: 22, bottomInset: 0, height: 76 },
    },
    CurledForward: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      drawn: { bearing: 1, width: 33, bottomInset: 2, height: 38 },
    },
    CurledSide: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      drawn: { bearing: 4, width: 32, bottomInset: 2, height: 40 },
    },
    CurledBack: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      drawn: { bearing: 7, width: 29, bottomInset: 2, height: 38 },
    },
    CurledLow: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      drawn: { bearing: 2, width: 33, bottomInset: 2, height: 40 },
    },
  }),
  [EntityKind.BasketBaller]: poseSheet('basket-baller', {
    DribbleAtHip: {
      anchor: 20,
      hurt: { near: 6, far: 11, floor: 10, ceiling: 62 },
      drawn: { bearing: 1, width: 23, bottomInset: 0, height: 126 },
    },
    DribbleRaised: {
      anchor: 20,
      hurt: { near: 4, far: 10, floor: 10, ceiling: 62 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 126 },
    },
    DribbleMid: {
      anchor: 20,
      hurt: { near: 4, far: 12, floor: 10, ceiling: 62 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 126 },
    },
    DribbleLow: {
      anchor: 20,
      hurt: { near: 5, far: 11, floor: 10, ceiling: 62 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 126 },
    },
    Upright: {
      anchor: 24,
      hurt: { near: 6, far: 15, floor: 10, ceiling: 62 },
      drawn: { bearing: 0, width: 16, bottomInset: 0, height: 126 },
    },
    Grounded: {
      anchor: 20,
      hurt: { near: 3, far: 23, floor: 3, ceiling: 11 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 38 },
    },
    SideOn: {
      anchor: 20,
      hurt: { near: 6, far: 15, floor: 10, ceiling: 62 },
      drawn: { bearing: 0, width: 16, bottomInset: 0, height: 126 },
    },
    BallRaised: {
      anchor: 20,
      hurt: { near: 9, far: 19, floor: 10, ceiling: 62 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 126 },
    },
    Head: {
      anchor: 20,
      hurt: { near: 4, far: 10, floor: 10, ceiling: 30 },
      drawn: { bearing: 2, width: 16, bottomInset: 0, height: 42 },
    },
    RaisedKnee: {
      anchor: 20,
      hurt: { near: 3, far: 11, floor: 10, ceiling: 55 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 122 },
    },
  }),
  [EntityKind.MafiosoBlade]: poseSheet('mafioso-blade', {
    Horizontal: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 32, height: 4 },
    },
    Diagonal: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 2, height: 10 },
    },
  }),
  [EntityKind.Granny]: poseSheet('granny', {
    WalkWide: {
      anchor: 24,
      hurt: { near: 8, far: 18, floor: 5, ceiling: 32 },
      drawn: { bearing: 4, width: 18, bottomInset: 0, height: 62 },
    },
    WalkUpright: {
      anchor: 24,
      hurt: { near: 9, far: 18, floor: 5, ceiling: 32 },
      drawn: { bearing: 6, width: 15, bottomInset: 0, height: 62 },
    },
    StepForward: {
      anchor: 24,
      hurt: { near: 8, far: 18, floor: 5, ceiling: 32 },
      drawn: { bearing: 4, width: 18, bottomInset: 0, height: 62 },
    },
    FeetTogether: {
      anchor: 24,
      hurt: { near: 9, far: 18, floor: 5, ceiling: 32 },
      drawn: { bearing: 6, width: 15, bottomInset: 0, height: 62 },
    },
    LeanForward: {
      anchor: 20,
      hurt: { near: 7, far: 19, floor: 5, ceiling: 32 },
      drawn: { bearing: 4, width: 20, bottomInset: 0, height: 62 },
    },
    Grounded: {
      anchor: 24,
      hurt: { near: 13, far: 20, floor: 5, ceiling: 20 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 26 },
    },
    Seated: {
      anchor: 24,
      hurt: { near: 13, far: 20, floor: 5, ceiling: 25 },
      drawn: { bearing: 0, width: 20, bottomInset: 0, height: 62 },
    },
    PurseRaised: {
      anchor: 24,
      hurt: { near: 17, far: 24, floor: 5, ceiling: 32 },
      drawn: { bearing: 4, width: 20, bottomInset: 0, height: 84 },
    },
    Head: {
      anchor: 24,
      hurt: { near: 0, far: 0, floor: 0, ceiling: 0 },
      drawn: { bearing: 7, width: 13, bottomInset: 0, height: 20 },
    },
    PurseDrawn: {
      anchor: 24,
      hurt: { near: 17, far: 24, floor: 5, ceiling: 32 },
      drawn: { bearing: 0, width: 21, bottomInset: 0, height: 84 },
    },
    Blank: {
      anchor: 24,
      hurt: { near: 17, far: 24, floor: 0, ceiling: 0 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
  }),
  [EntityKind.Gorilla]: poseSheet('gorilla', {
    KnuckleStand: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 72 },
    },
    WalkBent: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 68 },
    },
    WalkTall: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 68 },
    },
    LeapTucked: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 42, height: 72 },
    },
    LeapExtended: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 68 },
    },
    Grounded: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
    },
    ArmDrawn: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 82 },
    },
    ArmExtended: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 1, width: 23, bottomInset: 0, height: 82 },
    },
    Landing: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 42, height: 68 },
    },
  }),
  [EntityKind.Bulldog]: poseSheet('bulldog', {
    SitWide: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 2, width: 22, bottomInset: 0, height: 40 },
    },
    SitUpright: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 3, width: 21, bottomInset: 0, height: 42 },
    },
    CrouchWide: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 2, width: 22, bottomInset: 0, height: 40 },
    },
    CrouchUpright: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 3, width: 21, bottomInset: 0, height: 42 },
    },
    Leap: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 2, width: 22, bottomInset: 0, height: 54 },
    },
    Grounded: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 1, width: 23, bottomInset: 0, height: 30 },
    },
    Bark: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 3, width: 21, bottomInset: 0, height: 42 },
    },
    CrouchTurn: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 2, width: 22, bottomInset: 0, height: 42 },
    },
    FaceFront: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 2, width: 22, bottomInset: 0, height: 42 },
    },
    Blank: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
  }),
  [EntityKind.KarateGuy]: poseSheet('karate-guy', {
    RollSide: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 0, width: 23, bottomInset: 0, height: 42 },
    },
    RollTucked: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
    },
    RollFront: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 0, width: 23, bottomInset: 0, height: 42 },
    },
    Blank: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
    Standing: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 1, width: 23, bottomInset: 0, height: 80 },
    },
    Grounded: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 38 },
    },
    Followup: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 22, bottomInset: 16, height: 62 },
    },
    Block: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 84 },
    },
    Strike: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 4, width: 20, bottomInset: 0, height: 80 },
    },
  }),
  [EntityKind.GorillaAttack]: poseSheet('gorilla-attack', {
    ArmFirst: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 6, height: 18 },
    },
    ArmSecond: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 11, bottomInset: 0, height: 20 },
    },
    Banana: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 1, width: 9, bottomInset: 20, height: 18 },
    },
  }),
  [EntityKind.GrannyPurse]: poseSheet('granny-purse', {
    Purse: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 16, height: 18 },
    },
  }),
  [EntityKind.KarateHands]: poseSheet('karate-hands', {
    Diagonal: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 9, bottomInset: 14, height: 24 },
    },
    Horizontal: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 4, height: 28 },
    },
  }),
  [EntityKind.Basketball]: poseSheet('basketball', {
    Ball: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 4, width: 8, bottomInset: 0, height: 16 },
    },
  }),
  [EntityKind.Fatty]: poseSheet('fatty', {
    WalkWide: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 1, width: 23, bottomInset: 0, height: 84 },
    },
    WalkUpright: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 3, width: 21, bottomInset: 0, height: 84 },
    },
    WalkForward: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 1, width: 23, bottomInset: 0, height: 84 },
    },
    WalkBent: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 3, width: 21, bottomInset: 0, height: 84 },
    },
    StrikeReady: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 23, bottomInset: 0, height: 82 },
    },
    Grounded: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 38 },
    },
    BellyStrike: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 84 },
    },
  }),
  [EntityKind.SpeechBubble]: poseSheet('speech-bubble', {
    Exclamation: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 0, height: 42 },
    },
    NiceDog: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 22, bottomInset: 0, height: 42 },
    },
    Brute: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
    },
  }),
  [EntityKind.Motorcyclist]: poseSheet('motorcyclist', {
    RideForward: {
      anchor: 48,
      hurt: { near: 35, far: 40, floor: 20, ceiling: 55 },
      drawn: { bearing: 0, width: 48, bottomInset: 0, height: 72 },
    },
    RideCrouched: {
      anchor: 48,
      hurt: { near: 35, far: 40, floor: 20, ceiling: 55 },
      drawn: { bearing: 0, width: 48, bottomInset: 0, height: 72 },
    },
    ImpactRaised: {
      anchor: 48,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 48, bottomInset: 0, height: 82 },
    },
    ImpactRecoil: {
      anchor: 48,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 48, bottomInset: 0, height: 78 },
    },
    Hidden: {
      anchor: 48,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
  }),
  [EntityKind.InvisibleScalper]: poseSheet('invisible-scalper', {
    BlankA: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
    BlankB: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
    BlankC: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
    BlankD: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
    BlankE: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
    BlankF: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
    BlankG: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
    BlankH: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
    BlankI: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
  }),
  [EntityKind.FlyingHeart]: poseSheet('flying-heart', {
    Winged: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 20, height: 14 },
    },
    Heart: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 11, bottomInset: 22, height: 10 },
    },
  }),
  [EntityKind.InvisibleProjectile]: poseSheet('invisible-projectile', {
    Blank: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
    },
  }),
  [EntityKind.Scalper]: poseSheet('scalper', {
    WalkUpright: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 2, width: 18, bottomInset: 0, height: 42 },
    },
    WalkWide: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
    },
    WalkForward: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 23, bottomInset: 0, height: 42 },
    },
    OpenCoat: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
    },
  }),
  [EntityKind.Bomb]: poseSheet('bomb', {
    FuseFirst: {
      anchor: 12,
      hurt: { near: 6, far: 6, floor: 0, ceiling: 20 },
      drawn: { bearing: 0, width: 11, bottomInset: 20, height: 22 },
    },
    FuseSecond: {
      anchor: 12,
      hurt: { near: 6, far: 6, floor: 0, ceiling: 20 },
      drawn: { bearing: 0, width: 11, bottomInset: 20, height: 22 },
    },
    Explosion: {
      anchor: 12,
      hurt: { near: 6, far: 6, floor: 0, ceiling: 20 },
      drawn: { bearing: 0, width: 12, bottomInset: 22, height: 22 },
    },
  }),
} as const satisfies Record<EntityKind, PoseSheet<string>>;

/**
 * What the game reads for a frame index that is past the end of the table: the original reads
 * frame FF's geometry from the bytes following the table. These are the values it observes.
 */
export const UNINITIALIZED_POSE_GEOMETRY: PoseGeometry = {
  anchor: 192,
  hurt: { near: 12, far: 20, floor: 25, ceiling: 30 },
  drawn: { bearing: 24, width: 0, bottomInset: 38, height: 25 },
};

/**
 * Every pose of every sheet in global image order: sheets follow one another in ascending entity
 * kind (the order object keys that are integers enumerate in, whatever order the sheets above
 * are written in), and a sheet's poses follow in pose number. The position of a pose in this list
 * is its global sprite image number, which is what the renderer is given.
 */
export const spritePoses: readonly Pose[] = Object.values(actorPoses).flatMap((sheet) =>
  Object.values<Pose>(sheet.poses),
);

/** The bitmaps in global image order. */
export const spriteFiles: readonly string[] = spritePoses.map((pose) => pose.image);

const firstSpriteImages: Readonly<Record<number, number>> = (() => {
  const first: Record<number, number> = {};
  let next = 0;

  for (const [kind, sheet] of Object.entries(actorPoses)) {
    first[Number(kind)] = next;
    next += Object.keys(sheet.poses).length;
  }

  return first;
})();

/** The global sprite image number of pose 0 of a kind's sheet. */
export function firstSpriteImage(kind: number): number {
  const first = firstSpriteImages[kind];

  if (first === undefined) {
    throw new RangeError(`No sprite sheet for kind ${String(kind)}`);
  }

  return first;
}

/** The global sprite image number of a kind's pose; moves use the pose number local to the sheet. */
export function spriteImageNumber<Kind extends keyof typeof actorPoses>(
  kind: Kind,
  pose: keyof (typeof actorPoses)[Kind]['frames'],
): number {
  const local = (actorPoses[kind].frames as Record<string, number>)[pose as string];

  return firstSpriteImage(kind) + (local ?? 0);
}

/**
 * An absolute selector is the drawing's global image number plus this offset. The absolute range
 * starts at the first mafioso curl (`CurledForward`, the first drawing any actor borrows from
 * another sheet), so that drawing's selector is `FIRST_ABSOLUTE_SELECTOR`; this is 44 with the
 * sheets as they are.
 */
export const ABSOLUTE_SELECTOR_OFFSET =
  FIRST_ABSOLUTE_SELECTOR - spriteImageNumber(EntityKind.Mafioso, 'CurledForward');

/** The selector that shows `pose` of any sheet on any actor (for poses outside the actor's own sheet). */
export function absoluteSelector<Kind extends keyof typeof actorPoses>(
  kind: Kind,
  pose: keyof (typeof actorPoses)[Kind]['frames'],
): number {
  return spriteImageNumber(kind, pose) + ABSOLUTE_SELECTOR_OFFSET;
}
