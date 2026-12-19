import { STEP_MS } from '../timing.js';
import type { Pose } from '../units/shared/pose-sheet.js';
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

type Sprite = NonNullable<ReturnType<Unit['sprite']>> & {
  sequence?: {
    animation: NonNullable<Pose['animation']>;
    startMs: number;
    durationMs: number;
  };
};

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
  // A turn samples each live unit exactly once, however often the browser paints it.
  let previous: ReturnType<typeof snapshot> | undefined;
  let next: ReturnType<typeof snapshot> | undefined;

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

      previous = undefined;
      next = undefined;
      entry = { panorama, firstColumn };
    },
    leave() {
      previous = undefined;
      next = undefined;
      entry = undefined;
    },
    draw(screen, outgoing, progress = 1, timeMs = 0) {
      validateMethods(screen, 'screen', 'view');
      validateNumber(progress, 'progress');
      validateNumber(timeMs, 'timeMs');

      if (timeMs < 0) {
        throw new RangeError('timeMs must be non-negative');
      }

      if (progress < 0 || progress > 1) {
        throw new RangeError('progress must be between zero and one');
      }

      if (outgoing !== undefined) {
        validateImage(outgoing);
      }

      next ??= snapshot(timeMs);
      const { view, sprites } = next;
      const surface = screen.view({ ...WorldView, top: WorldView.top + view.top });

      if (progress < 1 && previous) {
        const left = previous.view.left + (view.left - previous.view.left) * progress;

        const at = previous.timeMs + (next.timeMs - previous.timeMs) * progress;

        background(screen, { ...view, left }, outgoing);

        for (const [unit, from] of previous.sprites) {
          sprite(surface, between(from, sprites.get(unit), progress), at);
        }

        return;
      }

      background(screen, view, outgoing);

      for (const placement of sprites.values()) {
        sprite(surface, placement, next.timeMs);
      }

      if (progress === 1) {
        previous = next;
        next = undefined;
      }
    },
  };

  function snapshot(timeMs: number): {
    view: Area;
    sprites: ReadonlyMap<Unit, Sprite>;
    timeMs: number;
  } {
    const sprites = new Map<Unit, Sprite>();
    let foreground: Unit | undefined;

    function capture(unit: Unit): void {
      const placement = unit.sprite();

      if (!placement) {
        return;
      }

      const animation = unit.state.shownPose?.animation;

      if (!animation) {
        sprites.set(unit, placement);

        return;
      }

      // Sample the original hold once. A hit can interrupt it, but a repaint cannot restart it.
      const last = previous?.sprites.get(unit)?.sequence;
      const sequence =
        last?.animation === animation
          ? last
          : {
              animation,
              startMs: timeMs,
              durationMs:
                animation.durationMs ?? Math.max(1, unit.state.shownFrame.framesLeft) * STEP_MS,
            };

      sprites.set(unit, { ...placement, sequence });
    }

    for (const unit of units.present()) {
      if (unit.state === units.player) {
        foreground = unit;
      } else {
        capture(unit);
      }
    }

    if (foreground) {
      capture(foreground);
    }

    return { view: camera.view, sprites, timeMs };
  }

  function background(screen: Surface, view: Area, outgoing?: Image): void {
    const surface = screen.view(view, StreetFrame);

    if (entry === undefined) {
      surface.fill(SCREEN_COLORS.ground);

      return;
    }

    const { panorama, firstColumn } = entry;
    const width = (panorama.width * view.height) / panorama.height;
    const draw = (left: number, top: number): void => {
      surface.draw(left, top, panorama, { width, height: view.height });
    };

    // What lies past the end of the street, and what a shake uncovers above it.
    // Longer streets still have real scenery beyond the original repeat point.
    if (view.left + view.width > width && view.left + view.width > PanoramaRepeatX) {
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

  function sprite(surface: Surface, placement: Sprite, timeMs: number): void {
    const name = pictureAt(placement, timeMs);
    const picture = pictures.get(name);

    if (picture === undefined) {
      throw new RangeError(`No picture for sprite ${name}`);
    }

    surface.draw(placement.left, placement.top, picture, {
      width: artUnits(picture.width, placement.artScale),
      height: artUnits(picture.height, placement.verticalScale),
      mirrored: placement.mirrored,
    });
  }
}

/** A one-shot holds its last drawing. Only an explicit loop repeats. */
function pictureAt({ image, sequence }: Sprite, timeMs: number): string {
  if (!sequence) {
    return image;
  }

  const {
    animation: { images, loop },
    startMs,
    durationMs,
  } = sequence;
  // Subtracting timestamps can put an exact frame boundary just below the deadline.
  const elapsed = Math.max(0, timeMs - startMs + Number.EPSILON * timeMs);
  const position = loop ? elapsed % durationMs : elapsed;
  const frame = Math.floor((position * images.length) / durationMs);

  return images[Math.min(frame, images.length - 1)] ?? image;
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
