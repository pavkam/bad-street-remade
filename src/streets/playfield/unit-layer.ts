import { hasActed, heldWidth, type Slot } from '../../units/state.js';
import { PLAYER_SLOT, SLOT_COUNT, type Slots } from './slots.js';
import { isSize, UnitSize } from '../../units/unit-size.js';
import { Facing } from '../../units/facing.js';
import { INITIAL_POSE } from '../../units/player/poses.js';
import type { Pose } from '../../units/shared/pose-sheet.js';
import { worldCoordinate, wrapPage } from '../../units/world.js';
import type { UnitKind } from '../../units/kinds.js';
import type { Area, Layer, Picture, Surface } from '../../rendering/index.js';
import type { Camera } from '../camera.js';

/** How far above the row it stands on a prop's anchor lies. */
const PROP_ANCHOR_ABOVE_ROW = 42;

/** A sprite's pixel is this many world units across, and down; a prop's may be one down. */
const SPRITE_PIXEL = { width: 2, height: 2, flatHeight: 1 } as const;
/** Rule: sprites stand on a grid of eight world units across (the original placed them by half-byte columns). */
const SPRITE_GRID_UNITS = 8;
/** The player's pose on the floor row moves its origin by this much; in the air there is no correction. */
const PLAYER_POSE_ORIGIN_CORRECTION = 8;

/** The correction before the player's first change of pose. */
const FIRST_POSE_ORIGIN_CORRECTION = 6;
/** The slot where launched things go, the highest; it is drawn last and so on top. */
const LAUNCHED_SLOT = SLOT_COUNT - 1;

/** Slots in the order their sprites are drawn: the others from the highest down, then the launched. */
const SPRITE_DRAW_ORDER: readonly number[] = [
  ...Array.from({ length: LAUNCHED_SLOT }, (_, below) => LAUNCHED_SLOT - 1 - below),
  LAUNCHED_SLOT,
];

/** The part of the world that is seen on the whole screen, the status panel too: a unit may stand over it. */
const WORLD_VIEW: Area = { left: 24, top: 50, width: 320, height: 200 };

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
function propPlace(prop: Slot): { x: number; y: number } | undefined {
  if (!hasActed(prop)) {
    return undefined;
  }

  const anchor = evenRow(wrapPage(prop.seen.height - PROP_ANCHOR_ABOVE_ROW));
  const x = gridX(prop.x);

  return x === 0 || anchor === 0 ? undefined : { x, y: wrapPage(anchor + PROP_ANCHOR_ABOVE_ROW) };
}

/** Every unit's sprite, over everything else on the screen. */
export class UnitLayer implements Layer {
  /** The player's drawn pose its origin correction was taken at; undefined while nothing is drawn. */
  private correctedPose: Pose | undefined = INITIAL_POSE;
  private correction = FIRST_POSE_ORIGIN_CORRECTION;

  constructor(
    private readonly slots: Pick<Slots, 'at' | 'items'>,
    /** Every pose's picture: the shipped ones and those the game's families bring. */
    private readonly pictures: ReadonlyMap<string, Picture>,
    private readonly camera: Pick<Camera, 'view'>,
  ) {}

  /** A unit's place is on the screen already (its motion carries it there), so only a shake moves the view. */
  get view(): Area {
    return { ...WORLD_VIEW, top: WORLD_VIEW.top + this.camera.view.top };
  }

  draw(surface: Surface): void {
    for (const index of SPRITE_DRAW_ORDER) {
      const slot = this.slots.at(index);
      const placed = this.place(slot);

      if (placed) {
        this.drawPose(surface, slot, placed);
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
  private playerCorrection(player: Slot, empty: boolean): number {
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
  private place(slot: Slot): PlacedSprite | undefined {
    let role: UnitKind | undefined = slot.role;
    let x: number;
    let y: number;

    if (isSize(slot.standing, UnitSize.Prop)) {
      const place = propPlace(slot);

      x = place?.x ?? 0;
      y = place?.y ?? 0;
      role = place === undefined ? undefined : slot.role;
    } else {
      x = gridX(slot.x);
      y = evenRow(slot.y);
    }

    const correction =
      slot.index === PLAYER_SLOT ? this.playerCorrection(slot, role === undefined) : 0;

    if (role === undefined) {
      slot.shownPose = undefined;
    }

    const pose = slot.shownPose;

    if (role === undefined || pose === undefined) {
      return undefined;
    }

    const { drawn } = pose;

    let right: number;

    if (slot.facing === Facing.Right) {
      right = worldCoordinate(worldCoordinate(x + drawn.bearing) + drawn.width);
    } else {
      // A mirrored picture is laid out inside the picture's size: its right edge is that width from
      // the origin, less the bearing. The original keeps this as a per-variant table of "frame bottoms"
      // whose ten values equal the variants' widths (tests/artwork-layout.test.mjs).
      right = worldCoordinate(x + heldWidth(slot) - drawn.bearing);
    }

    const bottom = wrapPage(y - drawn.bottomInset - correction);

    return { pose, left: right - drawn.width, top: wrapPage(bottom - drawn.height) };
  }

  private drawPose(surface: Surface, slot: Slot, { pose, left, top }: PlacedSprite): void {
    // A pose that draws nothing holds the unit's place only.
    if (pose.image === undefined) {
      return;
    }

    const sprite = this.pictures.get(pose.image);

    if (sprite === undefined) {
      throw new RangeError(`No picture for sprite ${pose.image}`);
    }

    const flat = isSize(slot.standing, UnitSize.Prop) && !slot.doubledLines;

    surface.picture(sprite, {
      left,
      top,
      width: (sprite.width * SPRITE_PIXEL.width) / pose.artScale,
      height:
        (sprite.height * (flat ? SPRITE_PIXEL.flatHeight : SPRITE_PIXEL.height)) / pose.artScale,
      mirrored: slot.facing !== Facing.Right,
    });
  }
}
