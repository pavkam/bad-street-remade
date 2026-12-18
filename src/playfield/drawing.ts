import { hasActed, heldWidth, type UnitState } from '../units/state.js';
import type { Camera, StreetScenery, StreetUnits } from './index.js';
import { isSize, UnitSize } from '../units/unit-size.js';
import { Facing } from '../units/facing.js';
import type { Pose } from '../units/shared/pose-sheet.js';
import { worldCoordinate, wrapPage } from '../units/world.js';
import type { Area, Image, Surface } from '../rendering/index.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import { HUD_HEIGHT } from '../hud/index.js';
import { StreetColumnUnits, StreetHeight } from '../geometry.js';
import { validateImage } from '../rendering/validation.js';
import { validateInteger, validateMethods, validateObject } from '../utils.js';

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

// Street five can scroll past the art at its second checkpoint. At column 233 the
// right edge repeats column 3. Apply the same 230-column loop to every panorama.
const SCENERY_LOOP_COLUMNS = 230;

const FRAME: Area = { left: 0, top: HUD_HEIGHT, width: 100, height: 100 - HUD_HEIGHT };

/** Where a sprite stands across the world: its x on the grid, counted across both pages. */
function gridX(worldX: number): number {
  return Math.floor(worldX / SPRITE_GRID_UNITS) * SPRITE_GRID_UNITS;
}

/** Rule: sprite rows are even (the lowest bit of a row is cleared). */
function evenRow(row: number): number {
  return row & ~1;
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

/** Draw the scrolling panorama and the sprites that share its camera shake. */
export function streetScenery(options: {
  camera: Pick<Camera, 'view'>;
  units: Pick<StreetUnits, 'present' | 'player'>;
  pictures: ReadonlyMap<string, Image>;
  replacements?: ReadonlyMap<string, Image> | undefined;
}): StreetScenery {
  validateObject(options, 'options');
  const { camera, units, pictures, replacements } = options;

  validateObject(camera, 'camera');
  validateObject(camera.view, 'camera.view');
  validateMethods(units, 'units', 'present');
  validateObject(units.player, 'units.player');
  validateMethods(pictures, 'pictures', 'get');

  if (replacements !== undefined) {
    validateMethods(replacements, 'replacements', 'get');
  }

  let entry: StreetScenery['entry'];
  let correctedPose: Pose | undefined;
  let correction = 0;

  return {
    get entry() {
      return entry;
    },
    enter(picture, firstColumn) {
      validateImage(picture);
      validateInteger(firstColumn, 'firstColumn');

      const panorama =
        picture.name === undefined ? picture : (replacements?.get(picture.name) ?? picture);

      if (panorama !== picture) {
        validateImage(panorama);
      }

      entry = { panorama, firstColumn };
    },
    leave() {
      entry = undefined;
    },
    draw(screen, outgoing) {
      validateMethods(screen, 'screen', 'view');

      if (outgoing !== undefined) {
        validateImage(outgoing);
      }

      const { view } = camera;

      background(screen, view, outgoing);
      const surface = screen.view({ ...WORLD_VIEW, top: WORLD_VIEW.top + view.top });
      const { player } = units;

      for (const { state } of units.present()) {
        if (state !== player) {
          sprite(surface, state, 0);
        }
      }

      if (player.role === undefined) {
        correctedPose = undefined;

        return;
      }

      // Take the floor correction only on a pose change, after this update's geometry is ready.
      if (correctedPose !== player.shownPose) {
        correctedPose = player.shownPose;
        correction = player.onFloorRow ? PLAYER_POSE_ORIGIN_CORRECTION : 0;
      }

      sprite(surface, player, correction);
    },
  };

  function background(screen: Surface, view: Area, outgoing?: Image): void {
    const surface = screen.view(view, FRAME);

    if (entry === undefined) {
      surface.fill(SCREEN_COLORS.ground);

      return;
    }

    const { panorama, firstColumn } = entry;
    const draw = (left: number, top: number): void => {
      surface.draw(left, top, panorama, { height: StreetHeight });
    };

    // What lies past the end of the street, and what a shake uncovers above it.
    const repeatAt = SCENERY_LOOP_COLUMNS * StreetColumnUnits;

    if (view.left + view.width > repeatAt) {
      draw(repeatAt, view.top);
    }

    if (view.top !== 0) {
      draw(0, view.top);
    }

    draw(0, 0);

    // The previous picture slides out below the fixed HUD as the first column moves left.
    const remaining = firstColumn * StreetColumnUnits - view.left;

    if (remaining > 0) {
      if (outgoing) {
        const left = (remaining / view.width - 1) * 100;

        screen.view(FRAME, FRAME).draw(left, 0, outgoing, { width: 100, height: 100 });
      } else {
        surface.fill(SCREEN_COLORS.ground, { ...view, width: remaining });
      }
    }
  }

  function sprite(surface: Surface, state: UnitState, offset: number): void {
    const pose = state.shownPose;

    if (pose?.image === undefined) {
      return;
    }

    const prop = isSize(state.standing, UnitSize.Prop);
    const origin = prop ? propPlace(state) : { x: gridX(state.x), y: evenRow(state.y) };

    if (!origin) {
      return;
    }

    const picture = pictures.get(pose.image);

    if (picture === undefined) {
      throw new RangeError(`No picture for sprite ${pose.image}`);
    }

    const { drawn, artScale } = pose;
    const mirrored = state.facing !== Facing.Right;
    // Mirroring uses the width of the standing, which may exceed the pose's own width.
    const right = worldCoordinate(
      origin.x + (mirrored ? heldWidth(state) - drawn.bearing : drawn.bearing + drawn.width),
    );
    const top = wrapPage(origin.y - drawn.bottomInset - offset - drawn.height);
    const pixelHeight = prop && !state.doubledLines ? SPRITE_PIXEL.flatHeight : SPRITE_PIXEL.height;

    surface.draw(right - drawn.width, top, picture, {
      width: (picture.width * SPRITE_PIXEL.width) / artScale,
      height: (picture.height * pixelHeight) / artScale,
      mirrored,
    });
  }
}
