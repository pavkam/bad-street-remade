import { STEP_MS } from '../timing.js';
import { blowsTakenBy, caughtByBlow, spotTurnsOf } from '../units/geometry.js';
import { edgeMet } from '../units/movement.js';
import type { Drawing, Pose } from '../units/shared/pose-sheet.js';
import { heldStanding, type UnitState } from '../units/state.js';
import { groundRowOf } from '../units/unit-size.js';
import type { Unit } from '../units/unit.js';
import type { Camera, DrawnHead, StreetScenery, StreetUnits } from './index.js';
import type { Area, Image, Surface } from '../rendering/index.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import {
  artUnits,
  fromFractions,
  OFFSCREEN_SPLIT_X,
  PanoramaRepeatX,
  type Side,
  StreetColumnUnits,
  WORLD_WIDTH,
  WorldView,
} from '../geometry.js';
import { validateImage } from '../rendering/validation.js';
import { validateInteger, validateMethods, validateNumber, validateObject } from '../utils.js';

/**
 * A blow moves a fighter by a few nudges of 7 to 67 units, with a rest after each. The picture trails
 * the rules' place and eases up to it with this time constant, so the nudges run together into one
 * slide that only ever slows down. Hit boxes stay where the rules put them; the picture is never drawn
 * more than `SHOVE_TRAIL_UNITS` behind.
 */
const SHOVE_TRAIL_UNITS = 32;
const SHOVE_EASE_MS = 80;
/** The part of a nudge shown at once. Showing none, or all, would make a later nudge a fresh start. */
const SHOVE_LEAD = 0.3;
/** A nudge this small is a step of the stride, unless a slide is under way; one over 128 is a teleport such as a re-entry. */
const SHOVE_MIN_UNITS = 10;
const SHOVE_MAX_UNITS = 128;
/** The rules can shove him clean out of the view. This much of his picture stays in it while he crashes. */
const SEEN_AT_EDGE_UNITS = 2 * StreetColumnUnits;

/**
 * A blow puts whoever is in the air on the ground in one turn. The picture falls there instead, faster
 * and faster: from the top of the player's highest jump in this time, in which he is seen to reel.
 */
const FALL_UNITS = 72;
const FALL_MS = 222;

/**
 * A camera that follows goes forward by a whole column and then rests for a turn or two. The picture shows
 * the street, and everyone on it, at the mean of the camera's places over this many turns: both of its
 * paces come out as one even glide.
 */
const GLIDE_TURNS = 6;

/** How fast one who was held at the edge falls in with the street, in units each turn. */
const EDGE_RELEASE_UNITS = 2;

/** The farthest a unit travels in one turn. Any longer way over the seam of the world is a new place. */
const SEAM_TRAVEL_UNITS = 32;

type Sprite = NonNullable<ReturnType<Unit['sprite']>> & {
  /** How far the picture trails the rules' place along x when sampled (negative behind a push to the right). */
  trail?: number;
  /** The right edge of the picture. */
  right?: number;
  /** How much less than the rest of the street he is shown behind the camera, to come in at the edge. */
  hold?: number;
  /** The unit's turns on the spot when sampled; a new one snaps the picture to the rules' place. */
  spotTurns?: number;
  /** The blows the unit had started to react to when sampled; a new one changes the drawing at once. */
  blowsTaken?: number;
  /** Where the feet were, and when, as a blow took him out of the air; while he is seen to fall. */
  fall?: { readonly bottom: number; readonly startMs: number } | undefined;
  /** The row above the ground that a blow has left him on; while he stays there he is drawn on the ground. */
  leftOnRow?: number | undefined;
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
  /** Where the camera was in the latest turns, for the glide. */
  let places: number[] = [];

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
      places = [];
      entry = { panorama, firstColumn };
    },
    leave() {
      previous = undefined;
      next = undefined;
      entry = undefined;
    },
    draw(screen, outgoing, progress = 1, timeMs = 0, overlay) {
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
        const lag = previous.lag + (next.lag - previous.lag) * progress;
        const left = previous.view.left + (view.left - previous.view.left) * progress - lag;
        // A shake shows an extra picture at the same instant. Release it immediately.
        const top =
          previous.timeMs === next.timeMs
            ? view.top
            : previous.view.top + (view.top - previous.view.top) * progress;
        const at = previous.timeMs + (next.timeMs - previous.timeMs) * progress;
        const surface = screen.view({ ...WorldView, top: WorldView.top + top });
        const scroll = (view.left - previous.view.left) * progress;

        background(screen, { ...view, left, top }, outgoing);

        const drawn = new Map<Unit, Sprite>();

        for (const [unit, from] of previous.sprites) {
          const to = sprites.get(unit);
          const start = from.hold ?? 0;
          const hold = start + ((to?.hold ?? start) - start) * progress;

          // Whoever is gone, or put elsewhere, keeps his last place on the street until the turn is over.
          // Only one who has been struck is seen to be struck from the first picture of the turn.
          const moved = shifted(
            to && to.blowsTaken !== from.blowsTaken
              ? struck(from, to, progress, (view.left - previous.view.left) * (1 - progress))
              : (between(from, to, progress) ?? shifted(from, -scroll)),
            lag - hold,
          );
          const placement = falling(moved, to?.fall ?? from.fall, at);

          drawn.set(unit, placement);
          sprite(surface, placement, at);
        }

        overlay?.(surface, (unit) => headOf(drawn.get(unit)), { left, top }, at);

        return;
      }

      const surface = screen.view({ ...WorldView, top: WorldView.top + view.top });
      const { lag } = next;
      const shown = { ...view, left: view.left - lag };

      background(screen, shown, outgoing);

      const drawn = new Map<Unit, Sprite>();

      for (const [unit, to] of sprites) {
        const placement = falling(
          shifted(to, (to.trail ?? 0) + lag - (to.hold ?? 0)),
          to.fall,
          next.timeMs,
        );

        drawn.set(unit, placement);
        sprite(surface, placement, next.timeMs);
      }

      overlay?.(surface, (unit) => headOf(drawn.get(unit)), shown, next.timeMs);

      if (progress === 1) {
        previous = next;
        next = undefined;
      }
    },
  };

  function snapshot(timeMs: number): {
    view: Area;
    /** How far the street is shown behind the camera. */
    lag: number;
    sprites: ReadonlyMap<Unit, Sprite>;
    timeMs: number;
  } {
    const sprites = new Map<Unit, Sprite>();
    const view = camera.view;
    const lag = glide(view.left, timeMs);
    let foreground: Unit | undefined;

    /** Where the unit is drawn in this pose, on its way to the ground if a blow took it out of the air. */
    function place(unit: Unit, pose: Pose | undefined): Sprite | undefined {
      const placement: Sprite | undefined = unit.sprite(pose);

      if (!placement) {
        return undefined;
      }

      const prior = previous?.sprites.get(unit);

      placement.blowsTaken = blowsTakenBy(unit.state);

      // Whoever is caught by a blow stays in the hands that hold him.
      if (prior && previous && !caughtByBlow(unit.state)) {
        putDown(placement, prior, unit.state);
        placement.fall = fallOf(placement, prior, previous.timeMs, timeMs);
      }

      return placement;
    }

    function capture(unit: Unit): void {
      const { motion, shownFrame, shownPose } = unit.state;
      let pose = unit.drawnPose(shownPose);
      let placement = place(unit, pose);

      // The rules may have him lie already. He reels until he is seen to be down.
      if (placement?.fall) {
        const { grounded, reel } = unit.definition.poses?.reactions ?? {};

        if (reel && pose === grounded) {
          pose = reel;
          placement = place(unit, pose);
        }
      }

      if (!placement) {
        return;
      }

      const prior = previous?.sprites.get(unit);
      const animation = pose?.animation;
      const edge = unit.state === units.player ? undefined : edgeMet(unit.state);

      // Count on below zero past the seam, so that the shove there is one way and not a new place.
      if (edge === 'left') {
        placement.left = leftOfSeam(placement.left);
        placement.x = leftOfSeam(placement.x);
      }

      placement.right =
        placement.left + artUnits(pictures.get(placement.image)?.width ?? 0, placement.artScale);
      placement.hold = holdAtEdge(placement.right, lag, prior, previous?.lag ?? 0);
      placement.spotTurns = spotTurnsOf(unit.state);

      // A swing moves whom it holds from hand to hand: easing that would leave him behind.
      if (unit.state !== units.player && prior?.spotTurns === placement.spotTurns && previous) {
        placement.trail = shoveTrail(placement, prior, previous.timeMs, timeMs, {
          scroll: view.left - previous.view.left,
          moving: motion.framesLeft !== undefined && motion.speed !== 0,
          speed: fromFractions(motion.speed),
          framesLeft: shownFrame.framesLeft,
          atEdge: edge && trailAtEdge(placement, edge, lag),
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

        if (
          !prior ||
          Math.abs(travelBetween(prior.x, placement.x) + scroll - pending - advance) <= tolerance
        ) {
          placement.left -= pending;
          placement.x -= pending;
        }
      }

      if (!animation) {
        sprites.set(unit, placement);

        return;
      }

      // Sample the original hold once. A hit can interrupt it, but a repaint cannot restart it.
      // A turn on the spot shows the same pose the other way round, from its first drawing.
      const last = prior?.spotTurns === placement.spotTurns ? prior.sequence : undefined;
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

    return { view, lag, sprites, timeMs };
  }

  /** How far the picture of the street stays behind the camera this turn. */
  function glide(left: number, timeMs: number): number {
    const sameTurn = previous?.timeMs === timeMs;

    // The opening scrolls at an even pace while the clock of the street stands still.
    if (sameTurn && left !== places.at(-1)) {
      places = [];
    }

    // The extra picture of a shake belongs to the same turn.
    if (!sameTurn || places.length === 0) {
      places = [...places, left].slice(-GLIDE_TURNS);
    }

    return left - places.reduce((sum, place) => sum + place, 0) / places.length;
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

  /** The top of a drawn sprite's picture, for what floats above it. */
  function headOf(placement: Sprite | undefined): DrawnHead | undefined {
    const picture = placement && pictures.get(placement.image);

    return (
      picture && {
        left: placement.left,
        top: placement.top,
        width: artUnits(picture.width, placement.artScale),
        height: artUnits(picture.height, placement.verticalScale),
        x: placement.x,
        mirrored: placement.mirrored,
      }
    );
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

/**
 * How far a unit has come along the street. The seam of the world lies just past the left edge of the
 * screen, where a wide unit is still seen, so a step over it counts as the step it is.
 */
function travelBetween(from: number, to: number): number {
  const direct = to - from;
  const overSeam = direct > 0 ? direct - WORLD_WIDTH : direct + WORLD_WIDTH;

  return Math.abs(overSeam) <= SEAM_TRAVEL_UNITS ? overSeam : direct;
}

/** The place of one at the left edge, below zero once he is past the seam. */
function leftOfSeam(place: number): number {
  return place > OFFSCREEN_SPLIT_X ? place - WORLD_WIDTH : place;
}

/** Where the picture trails the rules' place after the shove of this turn, if there was one. */
function shoveTrail(
  placement: Sprite,
  prior: Sprite,
  previousMs: number,
  timeMs: number,
  travel: {
    scroll: number;
    moving: boolean;
    speed: number;
    framesLeft: number;
    /** What keeps him in sight at the edge that stops him, if one does. */
    atEdge: number | undefined;
  },
): number {
  const trail = prior.trail ?? 0;

  if (timeMs <= previousMs) {
    return trail;
  }

  // The view shakes as he hits the edge, so he has to be seen there.
  if (travel.atEdge !== undefined) {
    return travel.atEdge;
  }

  const decayed = trail * Math.exp((previousMs - timeMs) / SHOVE_EASE_MS);

  const planned = travel.moving
    ? travel.speed * Math.max(0, travel.framesLeft - 1) + travel.speed
    : 0;
  const extra = travelBetween(prior.x, placement.x) + travel.scroll - planned;

  // Only a shove backwards is eased. A victim drawn short of the fist as it lands would look like a miss.
  const forward = placement.mirrored ? -1 : 1;

  if (
    Math.abs(extra) < (Math.abs(trail) < 1 ? SHOVE_MIN_UNITS : 1) ||
    Math.abs(extra) > SHOVE_MAX_UNITS ||
    extra * forward > 0
  ) {
    return decayed;
  }

  return Math.max(
    -SHOVE_TRAIL_UNITS,
    Math.min(SHOVE_TRAIL_UNITS, decayed - extra * (1 - SHOVE_LEAD)),
  );
}

/** How far to draw him from the rules' place, for a strip of him to stay in view at the edge that stops him. */
function trailAtEdge(
  { left, right = left }: Pick<Sprite, 'left' | 'right'>,
  edge: Side,
  lag: number,
): number {
  if (edge === 'left') {
    return Math.max(0, WorldView.left + SEEN_AT_EDGE_UNITS - (right + lag));
  }

  return Math.min(0, WorldView.left + WorldView.width - SEEN_AT_EDGE_UNITS - (left + lag));
}

/**
 * The street is shown behind the camera, which would give away who waits just out of its view on the
 * left. He is held at the edge until he comes in, and then falls in with the rest of the street.
 */
function holdAtEdge(
  right: number,
  lag: number,
  prior: Sprite | undefined,
  priorLag: number,
): number {
  if (right <= WorldView.left && !inPicture(prior, priorLag)) {
    return Math.max(0, right + lag - WorldView.left);
  }

  return Math.min(lag, Math.max(0, (prior?.hold ?? 0) - EDGE_RELEASE_UNITS));
}

/** Whether any of him was in the picture when the street was shown `lag` units behind the camera. */
function inPicture(sprite: Sprite | undefined, lag: number): boolean {
  if (!sprite) {
    return false;
  }

  const shift = lag + (sprite.trail ?? 0) - (sprite.hold ?? 0);
  const { left, right = left } = sprite;

  return (
    right + shift > WorldView.left + Number.EPSILON * WORLD_WIDTH &&
    left + shift < WorldView.left + WorldView.width
  );
}

/** The same drawing this much farther right. */
function shifted(sprite: Sprite, distance: number): Sprite {
  return { ...sprite, left: sprite.left + distance, x: sprite.x + distance };
}

/** The trail eased from one turn's value to the next's. */
function trailBetween(from: Sprite, to: Sprite, progress: number): number {
  const start = from.trail ?? 0;

  return start + ((to.trail ?? 0) - start) * progress;
}

/** The drawing of the blow, coming from where the body was to where the blow puts it. */
function struck(from: Sprite, to: Sprite, progress: number, scroll: number): Sprite {
  if (!between(from, to, progress)) {
    return shifted(to, scroll + (to.trail ?? 0));
  }

  const ahead = 1 - progress;
  // Measured back from the new place, which may lie past the seam of the world.
  const along = trailBetween(from, to, progress) - travelBetween(from.x, to.x) * ahead;

  const above = (to.bottom - from.bottom) * ahead;

  return { ...shifted(to, along), top: to.top - above, bottom: to.bottom - above };
}

/** A flying kick leaves its victim at his height until he has skidded to a stop. The picture has him on the ground. */
function putDown(placement: Sprite, prior: Sprite, state: UnitState): void {
  const struckNow = placement.blowsTaken !== prior.blowsTaken;

  if (!struckNow && prior.leftOnRow !== state.y) {
    return;
  }

  const above = groundRowOf(heldStanding(state)) - state.y;

  if (above > 0) {
    placement.leftOnRow = state.y;
    placement.top += above;
    placement.bottom += above;
  }
}

/** The fall that goes on, or starts with the blow of this turn, until his feet are where the rules put them. */
function fallOf(
  placement: Sprite,
  prior: Sprite,
  previousMs: number,
  timeMs: number,
): Sprite['fall'] {
  const fall =
    placement.blowsTaken === prior.blowsTaken
      ? prior.fall
      : { bottom: falling(prior, prior.fall, previousMs).bottom, startMs: previousMs };

  return falling(placement, fall, timeMs).bottom < placement.bottom ? fall : undefined;
}

/** The same drawing, no lower than he has fallen by then. */
function falling(sprite: Sprite, fall: Sprite['fall'], timeMs: number): Sprite {
  if (!fall) {
    return sprite;
  }

  const fallen = fall.bottom + FALL_UNITS * ((timeMs - fall.startMs) / FALL_MS) ** 2;
  const above = Math.max(0, sprite.bottom - fallen);

  return { ...sprite, top: sprite.top - above, bottom: sprite.bottom - above };
}

/**
 * Move the old drawing by the body's travel. Its own bearing and height last until the swap. There is
 * no way between two places when the unit is gone, turns round or is put elsewhere.
 */
function between(from: Sprite, to: Sprite | undefined, progress: number): Sprite | undefined {
  // A roll can flip the picture without moving the origin. A real turn can relocate it.
  if (!to || (from.mirrored !== to.mirrored && from.turnOffset !== 0)) {
    return undefined;
  }

  // Sliding over to the other side would take a swung opponent through the one swinging him.
  if (from.spotTurns !== to.spotTurns) {
    return undefined;
  }

  const dx = travelBetween(from.x, to.x);
  const dy = to.bottom - from.bottom;

  if (Math.abs(dx) > WorldView.width / 2 || Math.abs(dy) > WorldView.height / 2) {
    return undefined;
  }

  const along = dx * progress + trailBetween(from, to, progress);

  return {
    ...from,
    x: from.x + along,
    left: from.left + along,
    top: from.top + dy * progress,
    bottom: from.bottom + dy * progress,
  };
}
