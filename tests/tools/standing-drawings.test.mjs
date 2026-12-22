import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { capture } from '../../tools/motion/capture.mjs';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';

/**
 * While a unit stands in one pose its feet stay where they are, whatever the drawings of that pose
 * do above them: a foot may lift, but it may not slide along the street, sink or hover. Walks travel,
 * so planted-feet.test.mjs follows those along the street instead.
 */
const UNITS = [
  'player',
  'thug',
  'dribbler',
  'granny',
  'gorilla',
  'bulldog',
  'black-belt',
  'bruiser',
  'biker',
  'shorty',
];

/** How far the middle of a sole may move: the outline of a shoe is redrawn, the shoe is not moved. */
const TOLERANCE = 1;

/** Fewer columns than this are the tip of a heel or a toe, not a sole. */
const SOLE_COLUMNS = 6;

/** Rows from the floor in which a shoe shows its sole. */
const SOLE_ROWS = 4;

/** The poses in which the feet leave the street or travel over it, and why. */
const MOVING = {
  player: [
    // In the air.
    'JumpKneesTucked',
    'JumpTakeoff',
    'RisingLowBlowKneeBent',
    // He lands from the lunge with the foot where his stance has it.
    'TwoHandedPunchLunge',
  ],
  // He is thrown onto his seat, and only his head shows while he is slammed.
  thug: ['KnockbackSeated', 'SlamHeadOnly'],
  // In the air.
  gorilla: ['JumpKneesTucked', 'JumpArmsBack'],
  // He pushes off, hops, leaps and bounces on his front paws as he barks.
  bulldog: ['HopCrouched', 'HopUpright', 'LeapingBite', 'BarkMouthOpen'],
};

/**
 * The drawings of one pose show the same body. A limb that folds or a head that turns hides some of
 * it, up to an eighth. Past that he is seen to grow thin or fat as he moves.
 */
const BODY_CHANGE = 1 / 8;

/** The poses that show more or less of the body, and why. */
const TURNING = {
  // His legs come round to the front.
  thug: ['KnockbackSeated'],
  // He lands on the drawings of his walk, whose arms swing past the body.
  gorilla: ['JumpLanding'],
};

const pictures = new Map();

/** The soles, lowest row and covered share of a drawing, in the picture's own pixels. */
function shape(image) {
  if (!pictures.has(image)) {
    const { pixels, width, height, transparent } = decodeIndexedPng(
      readFileSync(`assets/graphics/sprites/${image}.png`),
      image,
    );
    const opaque = (x, y) => pixels[y * width + x] !== transparent;
    const columns = [...Array(width).keys()];
    const floor = [...Array(height).keys()].findLast((y) => columns.some((x) => opaque(x, y)));
    const runs = [];

    for (const x of columns) {
      if ([...Array(SOLE_ROWS).keys()].some((up) => opaque(x, floor - up))) {
        if (runs.at(-1)?.end === x) {
          runs.at(-1).end++;
        } else {
          runs.push({ start: x, end: x + 1 });
        }
      }
    }

    pictures.set(image, {
      height,
      area: pixels.filter((pixel) => pixel !== transparent).length / (width * height),
      floor: floor + 1,
      runs: runs.filter(({ start, end }) => end - start >= SOLE_COLUMNS),
    });
  }

  return pictures.get(image);
}

/** Where a drawing's soles are on the screen. */
function standing({ image, left, top, width, height, mirrored }) {
  const drawn = shape(image);

  return {
    image,
    floor: top + (drawn.floor * height) / drawn.height,
    soles: drawn.runs.map(({ start, end }) =>
      mirrored
        ? { start: left + width - end, end: left + width - start }
        : { start: left + start, end: left + end },
    ),
  };
}

/** How far a sole moved. Two shoes that touch show as one sole, which then holds either of them. */
function slideBetween(a, b) {
  const holds = (wide, narrow) =>
    narrow.start >= wide.start - TOLERANCE && narrow.end <= wide.end + TOLERANCE;

  return holds(a, b) || holds(b, a) ? 0 : Math.abs(a.start + a.end - b.start - b.end) / 2;
}

/** The drawings of each pose a unit holds, in the order they are first shown. */
function heldPoses(unit, direction) {
  const clips = capture({ unit }).clips.filter(({ label }) => label === 'pose sheet');
  const { frames } = clips.find((clip) => clip.direction === direction);
  const poses = Map.groupBy(
    frames.filter(({ image, pose }) => image && pose && !/^(Walk|Roll|Ride|Dribble)/.test(pose)),
    ({ pose }) => pose,
  );

  // A later sample of a drawing may already be on its way to the next pose.
  return [...poses].map(([pose, drawings]) => [
    pose,
    drawings.filter(({ image }, i) => drawings.findIndex((d) => d.image === image) === i),
  ]);
}

test('the near arm of the Gorilla stays where he swings it in the air as on the street', () => {
  for (const direction of ['right', 'left']) {
    const { clips } = capture({
      unit: 'gorilla',
      poses: ['WalkKnucklesDown', 'JumpKneesTucked'],
    });
    const { frames } = clips.find((clip) => clip.direction === direction);
    const drawn = (pose) => [
      ...new Set(frames.filter((frame) => frame.pose === pose).map(({ image }) => image)),
    ];

    assert.equal(drawn('JumpKneesTucked').length, 2);
    assert.deepEqual(drawn('JumpKneesTucked'), drawn('WalkKnucklesDown'));
  }
});

test('the paws of the Bulldog stay on the street while he barks, both ways', () => {
  const { clips } = capture({ unit: 'bulldog', method: 'soundAttack' });
  const barks = clips.filter(({ label }) => label === 'soundAttack');

  assert.equal(barks.length, 2);

  for (const { direction, frames } of barks) {
    // The clip starts and ends in his hop.
    const isBark = ({ pose }) => pose === 'BarkMouthOpen';
    const barking = frames.slice(frames.findIndex(isBark), frames.findLastIndex(isBark) + 1);
    const floors = barking.map((frame) => [frame.image, standing(frame).floor]);
    const street = floors.find(([image]) => image === 'bulldog/bark-mouth-open')[1];

    assert.deepEqual(
      floors.filter(([, floor]) => floor !== street),
      [],
      direction,
    );
  }
});

for (const unit of UNITS) {
  test(`the feet of the ${unit} stay put while it holds a pose, both ways`, () => {
    const faults = [];

    for (const direction of ['right', 'left']) {
      for (const [pose, drawings] of heldPoses(unit, direction)) {
        if (MOVING[unit]?.includes(pose)) {
          continue;
        }

        const [first, ...others] = drawings.map(standing);

        for (const { image, floor, soles } of others) {
          if (floor !== first.floor) {
            faults.push(`${direction} ${pose}: ${image} is ${first.floor - floor} off the floor`);
          }

          for (const sole of soles) {
            const slide = Math.min(...first.soles.map((other) => slideBetween(other, sole)));

            if (slide > TOLERANCE) {
              faults.push(`${direction} ${pose}: ${image} slides a foot by ${slide}`);
            }
          }
        }
      }
    }

    assert.deepEqual(faults, []);
  });

  test(`the ${unit} keeps its build while it holds a pose`, () => {
    const faults = [];

    for (const [pose, drawings] of heldPoses(unit, 'right')) {
      if (TURNING[unit]?.includes(pose)) {
        continue;
      }

      const [first, ...others] = drawings.map((d) => shape(d.image).area * d.width * d.height);

      others.forEach((area, i) => {
        if (Math.abs(area / first - 1) > BODY_CHANGE) {
          faults.push(
            `${pose}: ${drawings[i + 1].image} shows ${(area / first).toFixed(2)} of him`,
          );
        }
      });
    }

    assert.deepEqual(faults, []);
  });
}
