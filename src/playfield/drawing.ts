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
import { validateInteger, validateMethods, validateNumber, validateObject } from '../utils.js';

type Sprite = NonNullable<ReturnType<Unit['sprite']>>;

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
  // Only completed pictures become origins. Extra refreshes never move the next sample.
  let previousLeft: number | undefined;
  const previous = new Map<Unit, Sprite>();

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

      previous.clear();
      previousLeft = undefined;
      entry = { panorama, firstColumn };
    },
    leave() {
      previous.clear();
      previousLeft = undefined;
      entry = undefined;
    },
    draw(screen, outgoing, progress = 1) {
      validateMethods(screen, 'screen', 'view');
      validateNumber(progress, 'progress');

      if (progress < 0 || progress > 1) {
        throw new RangeError('progress must be between zero and one');
      }

      if (outgoing !== undefined) {
        validateImage(outgoing);
      }

      const { view } = camera;
      const surface = screen.view({ ...WorldView, top: WorldView.top + view.top });

      if (progress < 1 && previousLeft !== undefined) {
        const left = previousLeft + (view.left - previousLeft) * progress;

        background(screen, { ...view, left }, outgoing);

        for (const [unit, from] of previous) {
          sprite(
            surface,
            between(from, unit.state.role === undefined ? undefined : unit.sprite(), progress),
          );
        }

        return;
      }

      background(screen, view, outgoing);

      if (progress === 1) {
        previousLeft = view.left;
        previous.clear();
      }

      function drawUnit(unit: Unit): void {
        const placement = unit.sprite();

        if (placement) {
          sprite(surface, placement);

          if (progress === 1) {
            previous.set(unit, placement);
          }
        }
      }

      let foreground: Unit | undefined;

      for (const unit of units.present()) {
        if (unit.state === units.player) {
          foreground = unit;
        } else {
          drawUnit(unit);
        }
      }

      if (foreground) {
        drawUnit(foreground);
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

  function sprite(surface: Surface, placement: Sprite): void {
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

/** Keep the displayed pose up to its deadline. Never slide across a wrap, a turn or a departure. */
function between(from: Sprite, to: Sprite | undefined, progress: number): Sprite {
  if (from.mirrored !== to?.mirrored) {
    return from;
  }

  const dx = to.left - from.left;
  const dy = to.top - from.top;

  if (Math.abs(dx) > WorldView.width / 2 || Math.abs(dy) > WorldView.height / 2) {
    return from;
  }

  return { ...from, left: from.left + dx * progress, top: from.top + dy * progress };
}
