import { PLAYER_SLOT } from '../entities/entity-slots.js';
import { ActorSize, isSize } from '../entities/street-room.js';
import { Facing } from '../entities/motion-rules.js';
import type { Pose } from '../actors/sheets.js';
import { type Entity, type EntityPool, hasActed, heldWidth } from '../entities/pool.js';
import { requiredAt } from '../required.js';
import { worldCoordinate, wrapPage } from '../entities/coordinates.js';
import type { EntityKind } from '../entities/kinds.js';
import type { IndexedBitmap } from '../../resources.js';
import { drawSprite, unitsToPicture } from './drawing.js';
import type { Layer } from './renderer.js';
import { INITIAL_POSE } from '../actors/sheets.js';

/** How far above the row it stands on a prop's anchor lies. */
const PROP_ANCHOR_ABOVE_ROW = 42;

/** A sprite row drawn once (a prop without doubled lines) or on two picture lines. */
const SINGLE_LINE = 1;
const DOUBLED_LINE = 2;
/** Rule: sprites stand on a grid of eight world units across (the original placed them by half-byte columns). */
const SPRITE_GRID_UNITS = 8;
/** The player's pose on the floor row moves its origin by this much; in the air there is no correction. */
const PLAYER_POSE_ORIGIN_CORRECTION = 8;

/** The correction before the player's first change of pose. */
const FIRST_POSE_ORIGIN_CORRECTION = 6;
/** The slot where launched things go; it is drawn last and so on top. */
const LAUNCHED_SLOT = 4;

/** Entity slots in the order their sprites are drawn: the others from the highest down, then the launched. */
const SPRITE_DRAW_ORDER: readonly number[] = [
  ...Array.from({ length: LAUNCHED_SLOT }, (_, below) => LAUNCHED_SLOT - 1 - below),
  LAUNCHED_SLOT,
];

/** The world's zero lies this far left of and above the picture's upper left corner. */
const PICTURE_ORIGIN = { units: 24, rows: 50 } as const;

/** Where a sprite stands across the world: its x on the grid, counted across both pages. */
function gridX(worldX: number): number {
  return Math.floor(worldX / SPRITE_GRID_UNITS) * SPRITE_GRID_UNITS;
}

/** Rule: sprite rows are even (the original cleared the lowest bit of a row). */
function evenRow(row: number): number {
  return row & ~1;
}

/** What a slot draws now: its pose, and where its picture's left edge (world units) and top (rows) lie. */
interface PlacedSprite {
  pose: Pose;
  left: number;
  top: number;
}

/**
 * Where a prop is drawn, once it is free to act. The anchor lies one band above its row and on an
 * even row, as the original aligned its first repaint region; the prop is not drawn when its column
 * or its anchor is zero.
 */
function propPlace(prop: Entity): { x: number; y: number } | undefined {
  if (!hasActed(prop)) {
    return undefined;
  }

  const anchor = evenRow(wrapPage(prop.seen.height - PROP_ANCHOR_ABOVE_ROW));
  const x = gridX(prop.x);

  return x === 0 || anchor === 0 ? undefined : { x, y: wrapPage(anchor + PROP_ANCHOR_ABOVE_ROW) };
}

/** Every entity's sprite, over everything else on the screen. */
export class SpriteLayer implements Layer {
  /** The player's drawn pose its origin correction was taken at; undefined while nothing is drawn. */
  private correctedPose: Pose | undefined = INITIAL_POSE;
  private correction = FIRST_POSE_ORIGIN_CORRECTION;

  constructor(
    private readonly entities: Pick<EntityPool, 'items'>,
    /** Every pose's picture: the shipped ones and those the game's families bring. */
    private readonly pictures: ReadonlyMap<string, IndexedBitmap>,
  ) {}

  draw(picture: IndexedBitmap): void {
    for (const slot of SPRITE_DRAW_ORDER) {
      const actor = requiredAt(this.entities.items, slot);
      const placed = this.place(actor);

      if (placed) {
        this.drawPose(picture, actor, placed);
      }
    }
  }

  /**
   * The player's origin correction is taken whenever its drawn pose changes, and kept in between
   * (found by comparing recorded frames: it is not derived from the current pose). It is taken when
   * the picture is drawn, because only then has this update's geometry said whether the player
   * stands on the floor row; at the moment the pose is shown that is still last update's answer
   * (taking it there changes 75 recorded presents). An empty slot forgets the drawn pose, so the
   * next frame takes it again.
   */
  private playerCorrection(player: Entity, empty: boolean): number {
    if (this.correctedPose !== player.shownPose) {
      this.correctedPose = player.shownPose;
      this.correction = player.onFloorRow ? PLAYER_POSE_ORIGIN_CORRECTION : 0;
    }

    if (empty) {
      this.correctedPose = undefined;
    }

    return this.correction;
  }

  /**
   * The box of the slot's sprite, or undefined when nothing is drawn. An empty slot also forgets the
   * pose it showed. A prop has its own rule (`propPlace`).
   */
  private place(actor: Entity): PlacedSprite | undefined {
    let role: EntityKind | undefined = actor.role;
    let x: number;
    let y: number;

    if (isSize(actor.standing, ActorSize.Prop)) {
      const place = propPlace(actor);

      x = place?.x ?? 0;
      y = place?.y ?? 0;
      role = place === undefined ? undefined : actor.role;
    } else {
      x = gridX(actor.x);
      y = evenRow(actor.y);
    }

    const correction =
      actor.slot === PLAYER_SLOT ? this.playerCorrection(actor, role === undefined) : 0;

    if (role === undefined) {
      actor.shownPose = undefined;
    }

    const pose = actor.shownPose;

    if (role === undefined || pose === undefined) {
      return undefined;
    }

    const { drawn } = pose;

    let right: number;

    if (actor.facing === Facing.Right) {
      right = worldCoordinate(worldCoordinate(x + drawn.bearing) + drawn.width);
    } else {
      // A mirrored picture is laid out inside the picture's size: its right edge is that width from
      // the origin, less the bearing. The original keeps this as a per-variant table of "frame bottoms"
      // whose ten values equal the variants' widths (tests/artwork-layout.test.mjs).
      right = worldCoordinate(x + heldWidth(actor) - drawn.bearing);
    }

    const bottom = wrapPage(y - drawn.bottomInset - correction);

    return { pose, left: right - drawn.width, top: wrapPage(bottom - drawn.height) };
  }

  private drawPose(picture: IndexedBitmap, actor: Entity, { pose, left, top }: PlacedSprite): void {
    // A pose that draws nothing holds the actor's place only.
    if (pose.image === undefined) {
      return;
    }

    const sprite = this.pictures.get(pose.image);

    if (sprite === undefined) {
      throw new RangeError(`No picture for sprite ${pose.image}`);
    }

    drawSprite(picture, sprite, {
      left: unitsToPicture(left - PICTURE_ORIGIN.units),
      top: top - PICTURE_ORIGIN.rows,
      mirrored: actor.facing !== Facing.Right,
      linesPerRow:
        isSize(actor.standing, ActorSize.Prop) && !actor.doubledLines ? SINGLE_LINE : DOUBLED_LINE,
    });
  }
}
