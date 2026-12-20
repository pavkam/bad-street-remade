import { STEP_MS } from '../timing.js';
import type { Drawing, Pose } from '../units/shared/pose-sheet.js';
import type { Unit } from '../units/unit.js';
import type { Camera, StreetScenery, StreetUnits } from './index.js';
import type { Area, Image, Surface } from '../rendering/index.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import {
  artUnits,
  fromFractions,
  PanoramaRepeatX,
  StreetColumnUnits,
  WORLD_WIDTH,
  WorldView,
} from '../geometry.js';
import { validateImage } from '../rendering/validation.js';
import { validateInteger, validateMethods, validateNumber, validateObject } from '../utils.js';

/**
 * How much of the body's travel within one drawing of a planted stride is kept off the picture, so a
 * foot on the ground stays where it came down. Both ends are presentation: 0 slides each drawing with
 * the body (the planted foot skates), 1 steps the whole picture with every drawing, as the original
 * did. A quarter of the travel is still shown, which keeps a slow stride smooth while the foot
 * slides less than a pixel of the shipped art.
 */
const FOOT_LOCK = 0.75;

/** Two times computed from the same deadline can differ in the last bits. */
const TIME_TOLERANCE_MS = 1e-6;

/**
 * A fighter shoved by a blow is moved by the rules in one turn (a knockback is a few nudges of 12 to
 * 67 units). The picture trails the rules' place by the part of a shove that is over this many
 * units and eases up to it with this time constant, so it slides and settles instead of jumping. Hit
 * boxes stay where the rules put them; the picture is never drawn more than `SHOVE_TRAIL_UNITS` behind.
 */
const SHOVE_TRAIL_UNITS = 32;
const SHOVE_EASE_MS = 60;
/** A nudge this small is a step of the stride; one over 128 is a teleport such as a re-entry. */
const SHOVE_MIN_UNITS = 10;
const SHOVE_MAX_UNITS = 128;

type Sprite = NonNullable<ReturnType<Unit['sprite']>> & {
  /** How far the picture trails the rules' place along x when sampled (negative behind a push to the right). */
  trail?: number;
  sequence?: {
    animation: NonNullable<Pose['animation']>;
    startMs: number;
    durationMs: number;
    /** Where a planted stride's current drawing first appeared, when the pose plants its feet. */
    planted?: { drawingStartMs: number; x: number; bottom: number };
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

      if (progress < 1 && previous) {
        const left = previous.view.left + (view.left - previous.view.left) * progress;
        // A shake shows an extra picture at the same instant. Release it immediately.
        const top =
          previous.timeMs === next.timeMs
            ? view.top
            : previous.view.top + (view.top - previous.view.top) * progress;
        const at = previous.timeMs + (next.timeMs - previous.timeMs) * progress;
        const surface = screen.view({ ...WorldView, top: WorldView.top + top });

        background(screen, { ...view, left, top }, outgoing);

        for (const [unit, from] of previous.sprites) {
          const to = sprites.get(unit);

          sprite(surface, plant(between(from, to, progress), at, from, to), at);
        }

        return;
      }

      const surface = screen.view({ ...WorldView, top: WorldView.top + view.top });

      background(screen, view, outgoing);

      for (const placement of sprites.values()) {
        const eased = { ...placement, left: placement.left + (placement.trail ?? 0) };

        sprite(surface, plant(eased, next.timeMs, placement, placement), next.timeMs);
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
    const view = camera.view;
    let foreground: Unit | undefined;

    function capture(unit: Unit): void {
      const placement: Sprite | undefined = unit.sprite();

      if (!placement) {
        return;
      }

      const prior = previous?.sprites.get(unit);
      const { motion, shownFrame, shownPose } = unit.state;
      const animation = shownPose?.animation;

      if (unit.state !== units.player && prior && previous) {
        placement.trail = shoveTrail(placement, prior, previous.timeMs, timeMs, {
          scroll: view.left - previous.view.left,
          moving: motion.framesLeft !== undefined && motion.speed !== 0,
          speed: fromFractions(motion.speed),
          framesLeft: shownFrame.framesLeft,
        });
      }

      // The rules move a whole stride on its first turn. Leave the unplayed
      // part for later turns, keeping the camera's own movement immediate.
      if (motion.framesLeft !== undefined && motion.speed !== 0 && shownFrame.framesLeft > 1) {
        const speed = fromFractions(motion.speed);
        const pending = speed * (shownFrame.framesLeft - 1);
        const scroll = view.left - (previous?.view.left ?? view.left);
        const advance = previous?.timeMs === timeMs ? 0 : speed;

        // A blocked step, nudge or wrap can replace the requested travel.
        const tolerance = Number.EPSILON * WORLD_WIDTH;

        if (!prior || Math.abs(placement.x - prior.x + scroll - pending - advance) <= tolerance) {
          placement.left -= pending;
          placement.x -= pending;
        }
      }

      if (!animation) {
        sprites.set(unit, placement);

        return;
      }

      // Sample the original hold once. A hit can interrupt it, but a repaint cannot restart it.
      const last = prior?.sequence;
      const sequence =
        last?.animation === animation
          ? { ...last }
          : {
              animation,
              startMs: timeMs,
              durationMs:
                animation.durationMs ?? Math.max(1, unit.state.shownFrame.framesLeft) * STEP_MS,
            };

      if (shownPose.plantFeet) {
        sequence.planted = plantedAt(sequence, placement, timeMs, previous, prior);
      }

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

    return { view, sprites, timeMs };
  }

  function background(screen: Surface, view: Area, outgoing?: Image): void {
    const surface = screen.view(view);

    if (entry === undefined) {
      surface.fill(SCREEN_COLORS.ground);

      return;
    }

    const { panorama, firstColumn } = entry;
    const width = (panorama.width * view.height) / panorama.height;
    const size = { width, height: view.height };

    // The HUD covers the top of the panorama. Jumps and impacts reveal the art behind it.
    if (view.top < 0) {
      surface.fill(SCREEN_COLORS.ground, { ...view, height: -view.top });
    }

    // Longer streets still have real scenery beyond the original repeat point.
    if (view.left + view.width > width && view.left + view.width > PanoramaRepeatX) {
      surface.draw(PanoramaRepeatX, 0, panorama, size);
    }

    surface.draw(0, 0, panorama, size);

    // The previous picture slides out below the fixed HUD as the first column moves left.
    const remaining = firstColumn * StreetColumnUnits - view.left;

    if (remaining > 0) {
      if (outgoing) {
        const left = (remaining / view.width - 1) * 100;

        screen.draw(left, 0, outgoing, { width: 100, height: 100 });
      } else {
        surface.fill(SCREEN_COLORS.ground, { ...view, width: remaining });
      }
    }
  }

  function sprite(surface: Surface, placement: Sprite, timeMs: number): void {
    const { image, offsetX = 0, offsetY = 0, extraHeight = 0 } = pictureAt(placement, timeMs);
    const picture = pictures.get(image);

    if (picture === undefined) {
      throw new RangeError(`No picture for sprite ${image}`);
    }

    const left = placement.left + (placement.mirrored ? -offsetX : offsetX);
    const top = placement.top + offsetY - extraHeight;

    surface.draw(left, top, picture, {
      width: artUnits(picture.width, placement.artScale),
      height: artUnits(picture.height, placement.verticalScale) + extraHeight,
      mirrored: placement.mirrored,
    });
  }
}

/** A one-shot holds its last drawing. Only an explicit loop repeats. */
function pictureAt({ image, sequence }: Sprite, timeMs: number): Drawing {
  if (!sequence) {
    return { image };
  }

  const {
    animation: { frames, loop },
    startMs,
    durationMs,
  } = sequence;
  // Subtracting timestamps can put an exact frame boundary just below the deadline.
  const elapsed = Math.max(0, timeMs - startMs + Number.EPSILON * timeMs);
  const position = loop ? elapsed % durationMs : elapsed;
  const frame = Math.floor((position * frames.length) / durationMs);

  return frames[Math.min(frame, frames.length - 1)] ?? { image };
}

/** Where the picture trails the rules' place after the shove of this turn, if there was one. */
function shoveTrail(
  placement: Sprite,
  prior: Sprite,
  previousMs: number,
  timeMs: number,
  travel: { scroll: number; moving: boolean; speed: number; framesLeft: number },
): number {
  const decayed =
    (prior.trail ?? 0) *
    (timeMs > previousMs ? Math.exp((previousMs - timeMs) / SHOVE_EASE_MS) : 1);

  if (timeMs <= previousMs) {
    return prior.trail ?? 0;
  }

  const planned = travel.moving
    ? travel.speed * Math.max(0, travel.framesLeft - 1) + travel.speed
    : 0;
  const extra = placement.x - prior.x + travel.scroll - planned;

  // Only a shove backwards is eased. A victim drawn short of the fist as it lands would look like a miss.
  const forward = placement.mirrored ? -1 : 1;

  if (
    Math.abs(extra) < SHOVE_MIN_UNITS ||
    Math.abs(extra) > SHOVE_MAX_UNITS ||
    extra * forward > 0
  ) {
    return decayed;
  }

  return Math.max(-SHOVE_TRAIL_UNITS, Math.min(SHOVE_TRAIL_UNITS, decayed - extra));
}

/** The trail eased from one turn's value to the next's. */
function trailBetween(from: Sprite, to: Sprite, progress: number): number {
  const start = from.trail ?? 0;

  return start + ((to.trail ?? 0) - start) * progress;
}

/** When the drawing shown at a time began, counting from the start of the pose. */
function drawingStart(
  { animation: { frames, loop }, startMs, durationMs }: NonNullable<Sprite['sequence']>,
  timeMs: number,
): number {
  const elapsed = Math.max(0, timeMs - startMs + Number.EPSILON * timeMs);
  const cycle = loop ? Math.floor(elapsed / durationMs) * durationMs : 0;
  const position = loop ? elapsed % durationMs : elapsed;
  const frame = Math.min(Math.floor((position * frames.length) / durationMs), frames.length - 1);

  return startMs + cycle + (frame * durationMs) / frames.length;
}

/** The body's place when the drawing on show appeared, found between two turns' positions. */
function plantedAt(
  sequence: NonNullable<Sprite['sequence']>,
  placement: Sprite,
  timeMs: number,
  previous: { timeMs: number } | undefined,
  prior: Sprite | undefined,
): NonNullable<NonNullable<Sprite['sequence']>['planted']> {
  const drawingStartMs = drawingStart(sequence, timeMs);
  const held = prior?.sequence?.planted;

  if (held && Math.abs(held.drawingStartMs - drawingStartMs) < TIME_TOLERANCE_MS) {
    return held;
  }

  if (!prior || !previous || timeMs <= previous.timeMs) {
    return { drawingStartMs, x: placement.x, bottom: placement.bottom };
  }

  const share = Math.min(
    1,
    Math.max(0, (drawingStartMs - previous.timeMs) / (timeMs - previous.timeMs)),
  );

  return {
    drawingStartMs,
    x: prior.x + (placement.x - prior.x) * share,
    bottom: prior.bottom + (placement.bottom - prior.bottom) * share,
  };
}

/** Hold a planted stride's drawing where it appeared, apart from the share of travel left in. */
function plant(placement: Sprite, timeMs: number, from: Sprite, to: Sprite | undefined): Sprite {
  const { sequence } = placement;

  if (!sequence?.planted) {
    return placement;
  }

  const start = drawingStart(sequence, timeMs);
  const planted = [from, to]
    .map((sprite) => sprite?.sequence?.planted)
    .find((held) => held && Math.abs(held.drawingStartMs - start) < TIME_TOLERANCE_MS);

  if (!planted) {
    return placement;
  }

  const dx = placement.x - planted.x;
  const dy = placement.bottom - planted.bottom;

  if (Math.abs(dx) > WorldView.width / 2 || Math.abs(dy) > WorldView.height / 2) {
    return placement;
  }

  return {
    ...placement,
    left: placement.left - FOOT_LOCK * dx,
    top: placement.top - FOOT_LOCK * dy,
  };
}

/** Move the old drawing by the body's travel. Its own bearing and height last until the swap. */
function between(from: Sprite, to: Sprite | undefined, progress: number): Sprite {
  // A roll can flip the picture without moving the origin. A real turn can relocate it.
  if (!to || (from.mirrored !== to.mirrored && from.turnOffset !== 0)) {
    return from;
  }

  const dx = to.x - from.x;
  const dy = to.bottom - from.bottom;

  if (Math.abs(dx) > WorldView.width / 2 || Math.abs(dy) > WorldView.height / 2) {
    return from;
  }

  return {
    ...from,
    x: from.x + dx * progress,
    bottom: from.bottom + dy * progress,
    left: from.left + dx * progress + trailBetween(from, to, progress),
    top: from.top + dy * progress,
  };
}
