import type { Picture } from '../../rendering/index.js';
import spriteSizes from './compiled-sprite-sizes.js';

/** A sprite bitmap's width and its number of rows, as the picture files hold them. */
interface BitmapSize {
  readonly width: number;
  readonly rows: number;
}

/**
 * Where a pose's picture and its body are, relative to the unit. Everything is in world units: a
 * picture states its own resolution once, in its sheet (`PoseSheetOptions.artScale`), and only the
 * renderer turns world units back into the bitmap's pixels.
 */
export interface PoseGeometry {
  /**
   * Distance from the picture's left edge to the unit's origin when the pose faces right. Facing
   * left moves the origin to the mirrored point, a shift of the artwork width minus this.
   */
  readonly anchor: number;
  /**
   * Where the pose can be hit, as distances from the origin along the facing direction
   * (`near` to `far`) and as heights above the ground row (`floor` to `ceiling`), all in world units.
   */
  readonly hurt: {
    readonly near: number;
    readonly far: number;
    readonly floor: number;
    readonly ceiling: number;
  };
  /**
   * The picture's extent in world units, used to place it and to repaint what it covered. The
   * width and height are the bitmap's, scaled by the sheet's `artScale` (tests/unit-poses.test.mjs
   * checks every pose against its bitmap and lists the blank and exceptional poses); the tables
   * are built before any bitmap is decoded, so they state the numbers.
   */
  readonly drawn: {
    /** Gap from the origin to the picture's near edge when facing right. */
    readonly bearing: number;
    readonly width: number;
    /** Rows between the unit's ground row and the picture's lowest row. */
    readonly bottomInset: number;
    readonly height: number;
  };
}

/** One pose: the bitmap that draws it and where its picture and body are. */
export interface Pose extends PoseGeometry {
  /** The bitmap under `assets/graphics/sprites`, named after the pose; none for a pose that draws nothing. */
  readonly image: string | undefined;
  /**
   * How much larger than the shipped pictures the bitmap is drawn: 1 is their resolution (one
   * bitmap pixel for two world units each way), 2 twice as large. Only the renderer reads it; the
   * rules count in world units whatever the resolution.
   */
  readonly artScale: number;
}

/**
 * The three poses every fighter needs, from which the reaction roles it does not state itself are
 * filled in: standing (the stance and every step of a walk), hurt (recoil, reel, flinch and the head
 * thrown overhead) and fallen (lying flat).
 */
export interface FighterPoses<Name extends string = string> {
  readonly stand: Name;
  readonly hurt: Name;
  readonly fallen: Name;
}

/** What a sheet states about its pictures. */
export interface PoseSheetOptions<Name extends string = string> {
  /**
   * The bitmaps of a sheet that a family brings itself, by the pose's `image` name (`hopper/walk`);
   * the shipped sheets read the game's own.
   */
  readonly pictures?: Readonly<Record<string, Picture>>;
  /**
   * What most poses of the sheet have: a pose that states no `anchor` or `hurt` of its own takes
   * these, and only the poses that differ say so.
   */
  readonly common?: Pick<PoseDraft, 'anchor' | 'hurt'>;
  /** The pictures' resolution, a whole number of times the shipped one (default 1). */
  readonly artScale?: number;
  /** The reaction roles a sheet does not state take these (a role it does state keeps its own). */
  readonly fighter?: FighterPoses<Name>;
}

/** The poses of `FighterPoses` that play the roles of a fighter. */
const FIGHTER_ROLES: Readonly<Partial<Record<ReactionRole, keyof FighterPoses>>> = {
  stance: 'stand',
  walkSecond: 'stand',
  walkThird: 'stand',
  recoil: 'hurt',
  grounded: 'fallen',
  reel: 'hurt',
  head: 'hurt',
  flinch: 'hurt',
};

/** The highest hurt floor or ceiling a pose may state: heights count rows within the 256 of a page. */
const MAX_HURT_ROWS = 255;

/** The resolution of the shipped sprites (assets/graphics/sprites): two pixels across and down for each pixel at `artScale` 1. */
const SHIPPED_ART_SCALE = 2;

/** World units across one bitmap pixel of a picture at `artScale` 1. */
const UNITS_PER_ART_PIXEL = 2;

export interface PoseSheet<Name extends string> {
  /** The folder under `assets/graphics/sprites` that holds the sheet's own pictures. */
  readonly folder: string;
  readonly poses: Readonly<Record<Name, Pose>>;
  /** The pose that plays each reaction role, for the sheets that take part. */
  readonly reactions: Readonly<Partial<Record<ReactionRole, Pose>>>;
}

/**
 * The parts a pose can play in the reactions every fighter shares (mafioso, basket baller, granny,
 * gorilla, bulldog, karate guy, fatty). The shared moves name a part; each sheet declares which of
 * its poses plays it (`poseSheet`'s third argument, listed per sheet in tests/reaction-slots.test.mjs).
 */
export type ReactionRole =
  /** Upright pose the unit starts from and returns to; also the first pose of the walk. */
  | 'stance'
  | 'walkSecond'
  | 'walkThird'
  /** Only the sheets that walk off with four poses (granny, basket baller) draw this one. */
  | 'walkFourth'
  /** Leaning back from a blow, ready to be knocked further. */
  | 'recoil'
  /** Lying flat on the ground. */
  | 'grounded'
  /** Reeling backwards while being pushed. */
  | 'reel'
  /** The head drawn alone, shown while a unit is thrown overhead. */
  | 'head'
  /** Doubling over from a body blow. */
  | 'flinch'
  /**
   * The drawing the recovery waits behind, and the one it appears in. The recovery plays the
   * motorcyclist's own pose numbers on whichever sheet recovers (the speech bubble's included);
   * `poseOf` names the pose each sheet reached.
   */
  | 'recoveryHidden'
  | 'recoveryRide'
  /** The scalper's coat held open to offer a drop (the invisible scalper's is a blank). */
  | 'openCoat'
  /** The drawing of a thing that flies straight (STRAIGHT_THROW). */
  | 'thrownFirst'
  /** The crouched drawing of the falling recovery (the motorcyclist's own, a bubble's number reaches its own pose). */
  | 'recoveryCrouched';

/**
 * Which pose a step shows: a pose object, or the part it plays in a reaction, which `poseOf`
 * resolves on the unit's own sheet.
 */
export type PoseRef = Pose | ReactionRole;

/**
 * One pose as it is authored, in world units: where its body is and where its picture sits. The
 * picture's width and height are the bitmap's scaled to world units (by the sheet's `artScale`), so
 * a declaration states them only where the values differ, or as `blank` for a placeholder
 * that draws nothing.
 */
export interface PoseDraft {
  /** Where the origin is; the middle of the picture where it is not stated (the feet are under it). */
  readonly anchor?: number;
  /**
   * Where the pose can be hit; the whole picture, from its left edge (behind the origin) to its right
   * edge and from its lowest line to its top, where it is not stated.
   */
  readonly hurt?: PoseGeometry['hurt'];
  /** Gap from the origin to the picture's near edge when facing right. */
  readonly bearing?: number;
  /** Rows between the ground row and the picture's lowest row. */
  readonly bottomInset?: number;
  /** Drawn width, where it differs from the bitmap's. */
  readonly width?: number;
  /** Drawn height, where it differs from the bitmap's rows in world units. */
  readonly height?: number;
  /**
   * The picture this pose draws when it is not its own file: the name of another pose of the
   * sheet that looks the same (both draw that pose's bitmap), the file of another family's picture
   * (`karate-hands/diagonal`), or `null` for a frame that draws nothing. Each pose keeps
   * its own geometry.
   */
  readonly picture?: string | null;
}

// Each pose name is also its bitmap: `player/short-punch` holds the player's ShortPunch.
export function poseSheet<const Name extends string>(
  folder: string,
  poses: Readonly<Record<Name, PoseGeometry | PoseDraft>>,
  reactions: Readonly<Partial<Record<ReactionRole, NoInfer<Name>>>> = {},
  options: PoseSheetOptions<NoInfer<Name>> = {},
): PoseSheet<Name> {
  const { pictures } = options;
  // The shipped sprites are drawn at twice the base resolution; a family's own pictures state theirs.
  const artScale = options.artScale ?? (pictures === undefined ? SHIPPED_ART_SCALE : 1);

  checkArtScale(folder, artScale);

  const sizeOf = (image: string): BitmapSize | undefined =>
    pictures === undefined
      ? spriteSizes[image]
      : // A family's own sheet reads the sizes from the pictures it brings.
        sizeOfPicture(pictures[image]);
  const geometryOf = geometryReader(sizeOf, artScale, options.common);
  const names = Object.keys(poses) as Name[];
  const records = Object.fromEntries(
    names.map((name) => {
      const image = pictureOf(folder, name, poses[name], poses);

      return [name, { image, artScale, ...geometryOf(image, poses[name]) }];
    }),
  ) as Record<Name, Pose>;

  checkHurtRows(folder, records);

  return {
    folder,
    poses: records,
    reactions: reactionPosesOf(folder, records, reactions, options.fighter),
  };
}

function checkArtScale(folder: string, artScale: number): void {
  if (!Number.isInteger(artScale) || artScale < 1) {
    throw new RangeError(
      `The artScale of ${folder} must be a whole number from 1, not ${String(artScale)}`,
    );
  }
}

/** The rules take the hurt heights as rows of one page, with no wrap (`reachesInHeight`). */
function checkHurtRows(folder: string, records: Readonly<Record<string, Pose>>): void {
  for (const [name, { hurt }] of Object.entries(records)) {
    for (const [edge, rows] of [
      ['floor', hurt.floor],
      ['ceiling', hurt.ceiling],
    ] as const) {
      if (!Number.isInteger(rows) || rows < 0 || rows > MAX_HURT_ROWS) {
        throw new RangeError(
          `Pose ${name} of ${folder}: the hurt ${edge} is ${String(rows)}, but a height is a whole number of rows from 0 to ${String(MAX_HURT_ROWS)}`,
        );
      }
    }
  }
}

/** The poses that play the reaction roles: the ones stated, and the fighter's own where none is. */
function reactionPosesOf<Name extends string>(
  folder: string,
  records: Readonly<Record<Name, Pose>>,
  reactions: Readonly<Partial<Record<ReactionRole, Name>>>,
  fighter: FighterPoses<Name> | undefined,
): Partial<Record<ReactionRole, Pose>> {
  const stated = Object.entries(reactions) as [ReactionRole, Name][];
  const filledIn = Object.entries(FIGHTER_ROLES).flatMap(([role, part]) =>
    fighter === undefined || role in reactions
      ? []
      : [[role, fighter[part]] as [ReactionRole, Name]],
  );

  return Object.fromEntries(
    [...filledIn, ...stated].map(([role, pose]) => {
      if (!(pose in records)) {
        throw new RangeError(`The ${role} of ${folder} is ${pose}, which is not one of its poses`);
      }

      return [role, records[pose]];
    }),
  );
}

function sizeOfPicture(bitmap: Picture | undefined): BitmapSize | undefined {
  return bitmap === undefined ? undefined : { width: bitmap.width, rows: bitmap.height };
}

/** The sprite file that draws a pose: its own, or the one of the pose it shares a picture with. */
function pictureOf(
  folder: string,
  name: string,
  pose: PoseGeometry | PoseDraft,
  poses: Readonly<Record<string, PoseGeometry | PoseDraft>>,
): string | undefined {
  const picture = 'picture' in pose ? pose.picture : undefined;

  if (picture === undefined) {
    return `${folder}/${poseFileName(name)}`;
  }

  if (picture === null) {
    return undefined;
  }

  // A picture of another family, named by its file (`karate-hands/diagonal`).
  if (picture.includes('/')) {
    return picture;
  }

  if (!(picture in poses) || picture === name) {
    throw new RangeError(
      `Pose ${name} of ${folder} shares a picture with ${picture}, which is not another pose`,
    );
  }

  return `${folder}/${poseFileName(picture)}`;
}

/** The pose's full geometry: authored as is, or completed from its bitmap's size. */
function geometryReader(
  sizeOf: (image: string) => BitmapSize | undefined,
  artScale: number,
  common: PoseSheetOptions['common'] = {},
): (image: string | undefined, pose: PoseGeometry | PoseDraft) => PoseGeometry {
  return (image, pose) => {
    if ('drawn' in pose) {
      return pose;
    }

    if (image === undefined) {
      const anchor = pose.anchor ?? common.anchor;
      const hurt = pose.hurt ?? common.hurt;

      if (anchor === undefined || hurt === undefined) {
        throw new RangeError('A pose that draws nothing states its anchor and its hurt box');
      }

      return {
        anchor,
        hurt,
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      };
    }

    const size = sizeOf(image);

    if (size === undefined) {
      throw new RangeError(`No bitmap for pose ${image}`);
    }

    const drawn = {
      bearing: pose.bearing ?? 0,
      width: pose.width ?? worldUnitsOf(size.width, artScale, image),
      bottomInset: pose.bottomInset ?? 0,
      height: pose.height ?? worldUnitsOf(size.rows, artScale, image),
    };
    const anchor = pose.anchor ?? common.anchor ?? Math.floor(drawn.width / 2);

    return {
      anchor,
      hurt: pose.hurt ??
        common.hurt ?? {
          near: -anchor,
          far: drawn.width - anchor,
          floor: drawn.bottomInset,
          ceiling: drawn.bottomInset + drawn.height,
        },
      drawn,
    };
  };
}

/** A bitmap measure in world units: a bitmap pixel is two units at artScale 1, one at 2, and so on. */
function worldUnitsOf(pixels: number, artScale: number, image: string): number {
  const units = (pixels * UNITS_PER_ART_PIXEL) / artScale;

  if (!Number.isInteger(units)) {
    throw new RangeError(
      `${image} measures ${String(pixels)} pixels, which is not a whole number of world units at artScale ${String(artScale)}`,
    );
  }

  return units;
}

/** Kebab-case picture name of a PascalCase pose name. */
function poseFileName(pose: string): string {
  return pose.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

/** The pose a unit of the sheet is in when it comes into the street, until its action selects one: the first listed. */
export function firstPoseOf(sheet: Pick<PoseSheet<string>, 'poses'> | undefined): Pose | undefined {
  return sheet === undefined ? undefined : Object.values<Pose>(sheet.poses)[0];
}
