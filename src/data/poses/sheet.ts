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

export interface PoseSheet<Name extends string> {
  /** The folder under `assets/graphics/sprites` that holds the sheet's own pictures. */
  readonly folder: string;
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
/**
 * A picture shared by poses that look alike: the sprite file every transparent frame draws (a
 * 1 x 1 bitmap of palette zero), kept once at the top of `assets/graphics/sprites`.
 */
export const BLANK_PICTURE = 'blank.bmp';

/**
 * `shared` names, for a pose that draws the same picture as another pose of its sheet, that other
 * pose; or `BLANK_PICTURE` for a transparent frame. Each pose keeps its own number and geometry.
 */
export function poseSheet<const Name extends string>(
  folder: string,
  poses: Readonly<Record<Name, PoseGeometry>>,
  shared?: Readonly<Partial<Record<NoInfer<Name>, NoInfer<Name> | typeof BLANK_PICTURE>>>,
): PoseSheet<Name> {
  const names = Object.keys(poses) as Name[];
  const frames = Object.fromEntries(names.map((name, index) => [name, index])) as Record<
    Name,
    number
  >;
  const records = Object.fromEntries(
    names.map((name) => [name, { image: pictureOf(folder, name, shared ?? {}), ...poses[name] }]),
  ) as Record<Name, Pose>;

  return { folder, poses: records, frames };
}

/** The sprite file that draws a pose: its own, or the one it shares. */
function pictureOf(
  folder: string,
  name: string,
  shared: Readonly<Partial<Record<string, string>>>,
): string {
  const sharedWith = shared[name];

  if (sharedWith === BLANK_PICTURE) {
    return BLANK_PICTURE;
  }

  return `${folder}/${poseFileName(sharedWith ?? name)}`;
}

/** Kebab-case file name of a PascalCase pose name. */
function poseFileName(pose: string): string {
  return `${pose.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}.bmp`;
}
