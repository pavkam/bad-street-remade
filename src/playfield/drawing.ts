import type { Unit } from '../units/unit.js';
import type { Camera, StreetScenery, StreetUnits } from './index.js';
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
      let foreground: Unit | undefined;

      for (const unit of units.present()) {
        if (unit.state === units.player) {
          foreground = unit;
        } else {
          sprite(surface, unit);
        }
      }

      if (foreground) {
        sprite(surface, foreground);
      }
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
      surface.draw(left, top, panorama, {
        width: (panorama.width * view.height) / panorama.height,
        height: view.height,
      });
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

  function sprite(surface: Surface, unit: Unit): void {
    const placement = unit.sprite();

    if (!placement) {
      return;
    }

    const picture = pictures.get(placement.image);

    if (picture === undefined) {
      throw new RangeError(`No picture for sprite ${placement.image}`);
    }

    surface.draw(placement.left, placement.top, picture, {
      width: artUnits(picture.width, placement.artScale),
      height: artUnits(picture.height, placement.verticalScale),
      mirrored: placement.mirrored,
    });
  }
}
