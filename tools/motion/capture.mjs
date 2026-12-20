import artwork from '../../dist/compiled-artwork.js';
import { game } from '../../dist/game/game.js';
import { streetScenery } from '../../dist/playfield/drawing.js';
import { unitMotion } from '../../dist/playfield/motion.js';
import { STEP_MS } from '../../dist/timing.js';
import { validateInteger, validateNumber } from '../../dist/utils.js';
import { standardWalk } from '../../dist/units/enemies/walks.js';
import { Facing, headingOf } from '../../dist/units/facing.js';
import { FAMILIES, sharedSheets } from '../../dist/units/families.js';
import { playerStride } from '../../dist/units/player.js';
import { step } from '../../dist/units/shared/frames.js';
import { ActionLock } from '../../dist/units/state.js';

// Inspect the real locomotion scripts. A preview of a thrown object isolates its
// drawings and forward speed from the thrower's aim, random flight and impacts.
const moves = {
  player: { walk: (actor) => actor.presentFrames(playerStride) },
  thug: { walk: standardWalk, 'fast walk': (actor) => actor.fastWalk() },
  dribbler: { walk: (actor) => actor.walk() },
  granny: { walk: (actor) => actor.walk() },
  gorilla: { walk: (actor) => actor.walk() },
  bulldog: { hop: (actor) => actor.hop() },
  'black-belt': { roll: (actor) => actor.walk() },
  bruiser: { walk: (actor) => actor.walk() },
  shorty: { walk: (actor) => actor.walk(), run: (actor) => actor.run() },
  'invisible-shorty': { walk: (actor) => actor.walk() },
  biker: { ride: travel(486, 6) },
  banana: { spin: travel(270, 6, true) },
  basketball: { spin: travel(378, 8) },
  'granny-purse': { flight: travel(324, 8) },
  'invisible-projectile': { flight: travel(324, 8, false, 1) },
  'flying-heart': { flutter: travel(27, 8) },
  'speech-bubble': { drift: (actor) => actor.showNiceDogBubble() },
  bomb: { fuse: travel(0, 6) },
};

function travel(unitsPerSecond, turns, flip = false, drawingCount = 2) {
  return function* (actor, poses) {
    const pictures = Object.values(poses).slice(0, drawingCount);
    for (let i = 0; i < turns; i++) {
      if (flip) {
        actor.face(i % 2 ? 'backward' : 'forward');
      }
      yield actor.presentFrame(step(pictures[i % pictures.length], { unitsPerSecond }));
    }
  };
}

/** A still pose or a hand-picked sequence, in the same units as a move in a unit file. */
function sequence(names, milliseconds, unitsPerSecond) {
  return function* (actor, poses) {
    for (const name of names) {
      if (!Object.hasOwn(poses, name)) {
        throw new RangeError(`Unknown pose ${name}. Choose from ${Object.keys(poses).join(', ')}`);
      }
      const pose = poses[name];
      yield actor.presentFrame(
        step(pose, {
          milliseconds: milliseconds ?? Math.max(167, pose.animation?.durationMs ?? 0),
          unitsPerSecond,
        }),
      );
    }
  };
}

/** Project transparent sprite pixels onto the same axes as the renderer. */
export function landmarks(image) {
  const { pixels, width, height } = image;
  let top = height;
  let bottom = -1;
  let mass = 0;
  let total = 0;

  for (let i = 0; i < pixels.length; i++) {
    if (pixels[i] !== 0) {
      const row = Math.floor(i / width);
      top = Math.min(row, top);
      bottom = row;
      mass += (i % width) + 0.5;
      total++;
    }
  }
  if (!total) {
    return undefined;
  }
  // The upper fifth is useful for walking heads. The lowest opaque row can
  // include two feet, a wheel, a knuckle or a ball. Preserve each separate run.
  let crown = 0;
  let count = 0;
  const contacts = [];
  for (let y = top; y <= bottom; y++) {
    let run;
    for (let x = 0; x < width; x++) {
      if (pixels[y * width + x] === 0) {
        run = undefined;
        continue;
      }
      if (y - top < (bottom + 1 - top) / 5) {
        crown += x + 0.5;
        count++;
      }
      if (y === bottom) {
        if (!run) {
          run = [x, x];
          contacts.push(run);
        }
        run[1] = x + 1;
      }
    }
  }
  return { top, bottom: bottom + 1, center: mass / total, crown: crown / count, contacts };
}

function measure({ image, left, top, mirrored, width, height }, picture, marks) {
  const x = (column) =>
    left + (mirrored ? 1 - column / picture.width : column / picture.width) * width;
  const y = (row) => top + (row * height) / picture.height;
  return {
    image,
    left,
    top,
    mirrored,
    width,
    height,
    center: x(marks.center),
    crown: x(marks.crown),
    highest: y(marks.top),
    lowest: y(marks.bottom),
    contacts: marks.contacts.map(([a, b]) => [x(a), x(b)].sort((u, v) => u - v)),
  };
}

// A recording surface sees exactly which picture the game selected, including
// subframes between simulation turns. Nothing is instrumented in the page.
function record(current, actor, poses, direction, move) {
  const { units, camera } = current.playfield;
  const { pictures } = current.cast;
  const names = new Map([...pictures].map(([name, picture]) => [picture, name]));
  const keys = new Map(Object.entries(poses).map(([name, pose]) => [pose, name]));
  const landmarksByImage = new Map();
  const scenery = streetScenery({ units, camera, pictures });
  const motion = unitMotion(units, camera);
  const { state } = actor;
  const facing = direction === 'left' ? Facing.Left : Facing.Right;
  actor.appearAt({
    x: facing === Facing.Left ? 264 : 64,
    y: state.y,
    // Both speakers launch the lettering with inheritFacing disabled.
    facing: state.role === 'speech-bubble' ? Facing.Right : facing,
  });
  state.direction = headingOf(facing);
  state.actionLockTicks = ActionLock.None;
  state.doubledLines = !['banana', 'flying-heart', 'bomb'].includes(state.role);

  let ended = false;
  actor.beginBehavior({
    *create() {
      yield* move(actor, poses);
      ended = true;
      if (!actor.removed) {
        yield* move(actor, poses); // The next landing belongs to the seam as well.
      }
    },
  });
  const script = actor.script.sequence;
  const frames = [];
  let drawn;
  const screen = {
    view: () => screen,
    fill() {},
    draw(left, top, picture, placement) {
      const image = names.get(picture);
      if (!landmarksByImage.has(image)) {
        landmarksByImage.set(image, landmarks(picture));
      }
      const marks = landmarksByImage.get(image);
      if (!marks) {
        throw new Error(`${image} is completely transparent. Use picture: null for a blank pose.`);
      }
      drawn = measure({ image, left, top, ...placement }, picture, marks);
    },
  };

  let lastPose;
  // Include exact turn boundaries and both halves of a two-drawing hold.
  const samples = 6;
  for (let turn = 0; turn < 1800; turn++) {
    units.advanceAnimations();
    units.showSelectedPoses();
    units.unitsMovedSincePicture = true;
    motion.update();
    const pose = keys.get(state.shownPose);
    for (let i = turn === 0 ? samples : 1; i <= samples; i++) {
      const progress = i / samples;
      drawn = undefined;
      scenery.draw(screen, undefined, progress, turn * STEP_MS);
      frames.push({
        ms: (turn - 1 + progress) * STEP_MS,
        pose: i === samples ? pose : lastPose,
        ...drawn,
      });
    }
    lastPose = pose;
    if (ended || actor.removed || actor.script.sequence !== script) {
      if (turn === 0) {
        throw new RangeError(`The ${state.role} preview produced no timed drawings`);
      }
      return frames;
    }
  }
  throw new RangeError(
    `The ${state.role} preview exceeds 100 seconds. Choose a finite move or use --poses.`,
  );
}

/** Capture both facings from fresh actors. A family can be supplied before it ships on a street. */
export function capture({ family, unit, poses, hold, speed = 0, method } = {}) {
  validateNumber(speed, 'speed');
  if (hold !== undefined) {
    validateInteger(hold, 'hold', 1);
  }
  const families = family ? [...FAMILIES, family] : FAMILIES;
  const { cast } = game({ artwork, families });
  const sheets = Object.fromEntries(
    Object.entries(cast.kinds).map(([name, kind]) => [name, kind.poses]),
  );
  sheets['fight-cloud'] = sharedSheets.fightCloud;
  if (unit && !Object.hasOwn(sheets, unit)) {
    throw new RangeError(`Unknown unit ${unit}. Choose from ${Object.keys(sheets).join(', ')}`);
  }
  const clips = [];
  for (const kind of unit ? [unit] : Object.keys(sheets)) {
    const sheet = sheets[kind];
    const role = kind === 'fight-cloud' ? 'player' : kind;
    const spawn = Object.values(cast.spawns).find((entry) => entry.role === role);
    const previews = poses
      ? { sequence: sequence(poses, hold, speed) }
      : method
        ? { [method]: (actor) => actor[method]() }
        : { ...moves[kind], 'pose sheet': sequence(Object.keys(sheet.poses), hold, speed) };

    for (const [label, move] of Object.entries(previews)) {
      for (const direction of ['right', 'left']) {
        const current = game({ artwork, families });
        current.startSession(current.newGame(1));
        if (!spawn || current.playfield.spawn(spawn) !== 'spawned') {
          throw new Error(`No usable spawn for ${kind}`);
        }
        const actor = current.playfield.units.present().at(-1);
        if (
          method &&
          (!Object.hasOwn(actor, method) ||
            actor[method]?.constructor.name !== 'GeneratorFunction' ||
            actor[method].length !== 0)
        ) {
          throw new RangeError(`${kind} has no zero-argument move named ${method}`);
        }
        const frames = record(current, actor, sheet.poses, direction, move);
        clips.push({ unit: kind, label, direction, frames });
      }
    }
  }
  return { clips, pictures: cast.pictures };
}
