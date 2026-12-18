import { hasActed, heldWidth, type UnitState } from '../../units/state.js';
import type { StreetUnits } from './street-units.js';
import { isSize, UnitSize } from '../../units/unit-size.js';
import { Facing } from '../../units/facing.js';
import type { Pose } from '../../units/shared/pose-sheet.js';
import { worldCoordinate, wrapPage } from '../../units/world.js';
import type { Area, Layer, Picture, Surface } from '../../rendering/index.js';
import type { Camera } from '../camera.js';

/** How far above the row it stands on a prop's anchor lies. */
const PROP_ANCHOR_ABOVE_ROW = 42;

/** A sprite's pixel is this many world units across, and down; a prop's may be one down. */
const SPRITE_PIXEL = { width: 2, height: 2, flatHeight: 1 } as const;
/** Rule: sprites stand on a grid of eight world units across. */
const SPRITE_GRID_UNITS = 8;
/** The player's pose on the floor row moves its origin by this much; in the air there is no correction. */
const PLAYER_POSE_ORIGIN_CORRECTION = 8;

/** The part of the world that is seen on the whole screen, the status panel too: a unit may stand over it. */
const WORLD_VIEW: Area = { left: 24, top: 50, width: 320, height: 200 };

/** Where a sprite stands across the world: its x on the grid, counted across both pages. */
function gridX(worldX: number): number {
  return Math.floor(worldX / SPRITE_GRID_UNITS) * SPRITE_GRID_UNITS;
}

/** Rule: sprite rows are even (the lowest bit of a row is cleared). */
function evenRow(row: number): number {
  return row & ~1;
}

/** What a unit draws now: its pose, and where its picture's left edge (world units) and top (rows) lie. */
interface PlacedSprite {
  pose: Pose;
  left: number;
  top: number;
}

/**
 * Where a prop is drawn, once it is free to act. The anchor lies one band above its row and on an
 * even row; the prop is not drawn when its column
 * or its anchor is zero.
 */
function propPlace(prop: UnitState): { x: number; y: number } | undefined {
  if (!hasActed(prop)) {
    return undefined;
  }

  const anchor = evenRow(wrapPage(prop.seen.height - PROP_ANCHOR_ABOVE_ROW));
  const x = gridX(prop.x);

  return x === 0 || anchor === 0 ? undefined : { x, y: wrapPage(anchor + PROP_ANCHOR_ABOVE_ROW) };
}

/** Every unit's sprite, over everything else on the screen. */
export class UnitLayer implements Layer {
  /** The player's drawn pose its origin correction was taken at; undefined while he is not in the street. */
  private correctedPose: Pose | undefined = undefined;
  private correction = 0;

  constructor(
    private readonly units: Pick<StreetUnits, 'present' | 'player'>,
    /** Every pose's picture: the shipped ones and those the game's families bring. */
    private readonly pictures: ReadonlyMap<string, Picture>,
    private readonly camera: Pick<Camera, 'view'>,
  ) {}

  /** A unit's place is on the screen already (its motion carries it there), so only a shake moves the view. */
  get view(): Area {
    return { ...WORLD_VIEW, top: WORLD_VIEW.top + this.camera.view.top };
  }

  /**
   * The others are drawn in the order they came in, so what a unit throws lies over it, and the player
   * last, over them all.
   */
  draw(surface: Surface): void {
    const { player } = this.units;
    const others = this.units
      .present()
      .map(({ state }) => state)
      .filter((state) => state !== player);

    for (const state of player.role === undefined ? others : [...others, player]) {
      const placed = this.place(state, state === player ? this.playerCorrection(player) : 0);

      if (placed) {
        this.drawPose(surface, state, placed);
      }
    }

    if (player.role === undefined) {
      // He is gone: his next first picture takes the correction again.
      this.correctedPose = undefined;
    }
  }

  /**
   * The player's origin correction is taken whenever its drawn pose changes, and kept in between
   * (it is not derived from the current pose). It is taken when
   * the picture is drawn, because only then has this update's geometry said whether the player
   * stands on the floor row; at the moment the pose is shown that is still last update's answer.
   */
  private playerCorrection(player: UnitState): number {
    if (this.correctedPose !== player.shownPose) {
      this.correctedPose = player.shownPose;
      this.correction = player.onFloorRow ? PLAYER_POSE_ORIGIN_CORRECTION : 0;
    }

    return this.correction;
  }

  /**
   * The box of the unit's sprite, or undefined when nothing is drawn. A prop has its own rule
   * (`propPlace`).
   */
  private place(state: UnitState, correction: number): PlacedSprite | undefined {
    const pose = state.shownPose;
    let x: number;
    let y: number;

    if (isSize(state.standing, UnitSize.Prop)) {
      const place = propPlace(state);

      if (place === undefined) {
        return undefined;
      }

      ({ x, y } = place);
    } else {
      x = gridX(state.x);
      y = evenRow(state.y);
    }

    if (pose === undefined) {
      return undefined;
    }

    const { drawn } = pose;

    let right: number;

    if (state.facing === Facing.Right) {
      right = worldCoordinate(worldCoordinate(x + drawn.bearing) + drawn.width);
    } else {
      // A mirrored picture is laid out inside the picture's size: its right edge is that width from
      // the origin, less the bearing (tests/artwork-layout.test.mjs).
      right = worldCoordinate(x + heldWidth(state) - drawn.bearing);
    }

    const bottom = wrapPage(y - drawn.bottomInset - correction);

    return { pose, left: right - drawn.width, top: wrapPage(bottom - drawn.height) };
  }

  private drawPose(surface: Surface, state: UnitState, { pose, left, top }: PlacedSprite): void {
    // A pose that draws nothing holds the unit's place only.
    if (pose.image === undefined) {
      return;
    }

    const sprite = this.pictures.get(pose.image);

    if (sprite === undefined) {
      throw new RangeError(`No picture for sprite ${pose.image}`);
    }

    const flat = isSize(state.standing, UnitSize.Prop) && !state.doubledLines;

    surface.picture(sprite, {
      left,
      top,
      width: (sprite.width * SPRITE_PIXEL.width) / pose.artScale,
      height:
        (sprite.height * (flat ? SPRITE_PIXEL.flatHeight : SPRITE_PIXEL.height)) / pose.artScale,
      mirrored: state.facing !== Facing.Right,
    });
  }
}
