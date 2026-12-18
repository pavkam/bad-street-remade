import type { UnitState } from '../units/state.js';
import type { Camera, StreetScenery, StreetUnits } from './index.js';
import { playerPoseOffset, spritePlacement } from '../units/geometry.js';
import type { Pose } from '../units/shared/pose-sheet.js';
import type { Area, Image, Surface } from '../rendering/index.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import {
  artUnits,
  PanoramaRepeatX,
  StreetColumnUnits,
  StreetFrame,
  WorldView,
} from '../geometry.js';
import { validateImage } from '../rendering/validation.js';
import { validateInteger, validateMethods, validateObject } from '../utils.js';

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
      const surface = screen.view({ ...WorldView, top: WorldView.top + view.top });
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
        correction = playerPoseOffset(player);
      }

      sprite(surface, player, correction);
    },
  };

  function background(screen: Surface, view: Area, outgoing?: Image): void {
    const surface = screen.view(view, StreetFrame);

    if (entry === undefined) {
      surface.fill(SCREEN_COLORS.ground);

      return;
    }

    const { panorama, firstColumn } = entry;
    const draw = (left: number, top: number): void => {
      surface.draw(left, top, panorama, { height: view.height });
    };

    // What lies past the end of the street, and what a shake uncovers above it.
    if (view.left + view.width > PanoramaRepeatX) {
      draw(PanoramaRepeatX, view.top);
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

        screen.view(StreetFrame, StreetFrame).draw(left, 0, outgoing, { width: 100, height: 100 });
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

    const placement = spritePlacement(state, pose, offset);

    if (!placement) {
      return;
    }

    const picture = pictures.get(pose.image);

    if (picture === undefined) {
      throw new RangeError(`No picture for sprite ${pose.image}`);
    }

    surface.draw(placement.left, placement.top, picture, {
      width: artUnits(picture.width, pose.artScale),
      height: artUnits(picture.height, placement.verticalScale),
      mirrored: placement.mirrored,
    });
  }
}
