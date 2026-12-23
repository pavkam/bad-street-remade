import assert from 'node:assert/strict';
import test from 'node:test';
import { capture } from '../../tools/motion/capture.mjs';
import { unitKinds } from '../adapters/shipped.mjs';

// Timelines name the drawings in display order, starting at zero milliseconds.
// The last drawing of a loop is the first of the next cycle, so the join is tested too.
const slow = [0, 83, 167, 250, 333, 417, 500, 583, 667];
const normal = [0, 56, 111, 167, 222, 278, 333, 389, 444];
const fast = [0, 28, 56, 83, 111, 139, 167, 194, 222, 250, 278, 306, 333, 361, 389, 417, 444];

function loop(times, ...drawings) {
  return [...drawings, drawings[0]].map((image, i) => [times[i], image]);
}

const thug = loop(
  normal,
  'walk-long-stride',
  'walk-heel-lift',
  'walk-feet-together',
  'walk-foot-passing',
  'walk-front-foot-raised',
  'walk-heel-down',
);
const shorty = [
  'walk-feet-together',
  'walk-foot-passing',
  'walk-long-stride',
  'walk-heel-lift',
  'walk-front-foot-raised',
  'walk-heel-down',
];
const ride = [
  'ride-leaning-forward',
  'ride-suspension-dip',
  'ride-low-over-handlebars',
  'ride-low-suspension-dip',
];
const wings = ['heart-wings-up', 'heart-wings-falling', 'heart-wings-down', 'heart-wings-rising'];
const fuse = ['bomb-fuse-long', 'bomb-fuse-long-flare', 'bomb-fuse-short', 'bomb-fuse-short-flare'];

// Unit, move, duration in ms, travel in world units, changes. For an uneven
// hold, list the first visible sample of each drawing. A third field marks
// drawings turned against the direction of travel.
const movements = [
  [
    'player',
    'walk',
    667,
    36,
    loop(
      slow,
      'walk-long-stride',
      'walk-heel-lift',
      'walk-rear-foot-raised',
      'walk-foot-passing',
      'walk-heel-first',
      'walk-heel-down',
      'walk-knees-bent',
      'walk-knee-through',
    ),
  ],
  ['thug', 'walk', 333, 22.5, thug],
  ['thug', 'fast walk', 333, 27, thug],
  [
    'dribbler',
    'walk',
    444,
    24,
    loop(
      normal,
      'dribble-ball-by-knee',
      'dribble-ball-rising',
      'dribble-ball-at-waist',
      'dribble-ball-falling',
      'dribble-ball-by-shin',
      'dribble-ball-near-ground',
      'dribble-ball-on-ground',
      'dribble-ball-rebound',
    ),
  ],
  [
    'granny',
    'walk',
    222,
    12,
    loop(normal, 'walk-long-stride', 'walk-heel-lift', 'walk-feet-together', 'walk-foot-passing'),
  ],
  [
    'gorilla',
    'walk',
    500,
    27,
    loop(
      slow,
      'walk-front-arm-down',
      'walk-front-arm-lift',
      'walk-knuckles-down',
      'walk-knuckles-bent',
      'walk-rear-arm-down',
      'walk-rear-arm-bent',
    ),
  ],
  [
    'bulldog',
    'hop',
    500,
    41.5,
    [
      [0, 'hop-crouched'],
      [56, 'hop-push-off'],
      [111, 'hop-upright'],
      [139, 'hop-feet-tucked'],
      [389, 'hop-crouched'],
      [444, 'hop-push-off'],
    ],
  ],
  [
    'black-belt',
    'roll',
    444,
    72,
    [
      [0, 'roll-sideways'],
      [56, 'roll-shoulder-down'],
      [111, 'roll-head-down'],
      [167, 'roll-legs-together'],
      [222, 'roll-sideways', true],
      [278, 'roll-shoulder-down', true],
      [333, 'roll-feet-forward', true],
      [389, 'roll-soles-turned', true],
      [444, 'roll-sideways'],
    ],
  ],
  [
    'bruiser',
    'walk',
    444,
    36,
    loop(
      normal,
      'walk-long-stride',
      'walk-heel-lift',
      'walk-feet-together',
      'walk-foot-passing',
      'walk-front-foot-raised',
      'walk-heel-down',
      'walk-knees-bent',
      'walk-knee-through',
    ),
  ],
  ['biker', 'ride', 333, 162, loop(fast, ...ride, ...ride, ...ride)],
  ['shorty', 'walk', 333, 18, loop(normal, ...shorty)],
  ['shorty', 'run', 167, 18, loop(fast, ...shorty)],
  [
    'bomb-drop',
    'walk',
    333,
    null,
    [
      [0, 'hidden WalkFeetTogether'],
      [111, 'hidden WalkLongStride'],
      [222, 'hidden WalkFrontFootRaised'],
      [333, 'hidden WalkFeetTogether'],
    ],
  ],
  [
    'basketball',
    'spin',
    444,
    168,
    [
      [0, 'thrown-basketball'],
      [74, 'thrown-basketball-quarter-turn'],
      [148, 'thrown-basketball-half-turn'],
      [213, 'thrown-basketball'],
      [287, 'thrown-basketball-quarter-turn'],
      [352, 'thrown-basketball-half-turn'],
      [426, 'thrown-basketball'],
    ],
  ],
  [
    'banana',
    'spin',
    333,
    54,
    [
      [0, 'thrown-banana'],
      [56, 'thrown-banana', true],
      [83, 'thrown-banana-turn', true],
      [111, 'thrown-banana-turn'],
      [167, 'thrown-banana', true],
      [222, 'thrown-banana'],
      [241, 'thrown-banana-turn'],
      [278, 'thrown-banana-turn', true],
      [324, 'thrown-banana', true],
      [333, 'thrown-banana'],
    ],
  ],
  [
    'granny-purse',
    'flight',
    444,
    144,
    loop(
      [0, 111, 222, 333, 444],
      'thrown-purse',
      'thrown-purse-tilted',
      'thrown-purse',
      'thrown-purse-tilted',
    ),
  ],
  ['flying-heart', 'flutter', 444, 12, loop(fast, ...wings, ...wings, ...wings, ...wings)],
  ['bomb', 'fuse', 333, 0, loop(fast, ...fuse, ...fuse, ...fuse)],
  ['businessman', 'walk', 333, 22.5, thug],
  ['pimp', 'walk', 333, 22.5, thug],
  [
    'street-girl',
    'walk',
    333,
    18,
    loop(
      [0, 83, 167, 250, 333],
      'walk-long-stride',
      'walk-heel-lift',
      'walk-feet-together',
      'walk-foot-passing',
    ),
  ],
  [
    'stiletto',
    'flight',
    444,
    120,
    loop(
      [0, 111, 222, 333, 444],
      'thrown-stiletto',
      'thrown-stiletto-tilted',
      'thrown-stiletto',
      'thrown-stiletto-tilted',
    ),
  ],
  [
    'cat',
    'hop',
    500,
    55,
    [
      [0, 'hop-crouched'],
      [56, 'hop-push-off'],
      [111, 'hop-upright'],
      [139, 'hop-feet-tucked'],
      [389, 'hop-crouched'],
      [444, 'hop-push-off'],
    ],
  ],
  [
    'cat-lady',
    'trot',
    333,
    18,
    loop(
      [0, 83, 167, 250, 333],
      'walk-long-stride',
      'walk-heel-lift',
      'walk-feet-together',
      'walk-foot-passing',
    ),
  ],
  [
    'old-man',
    'stroll',
    444,
    12,
    loop(
      [0, 111, 222, 333, 444],
      'walk-long-stride',
      'walk-heel-lift',
      'walk-feet-together',
      'walk-foot-passing',
    ),
  ],
  [
    'brick-phone',
    'flight',
    444,
    96,
    loop(
      [0, 111, 222, 333, 444],
      'thrown-phone',
      'thrown-phone-tilted',
      'thrown-phone',
      'thrown-phone-tilted',
    ),
  ],
  [
    'brute-bubble',
    'say',
    500,
    null,
    [
      [0, 'bubble-brute'],
      [500, 'hidden BubbleBrute'],
    ],
  ],
  [
    'exclamation-bubble',
    'say',
    222,
    null,
    [
      [0, 'bubble-exclamation'],
      [222, 'hidden BubbleExclamation'],
    ],
  ],
  [
    'nice-dog-bubble',
    'say',
    1000,
    null,
    [
      [0, 'bubble-nice-dog'],
      [1000, 'hidden BubbleNiceDog'],
    ],
  ],
  [
    'damn-kids-bubble',
    'say',
    500,
    null,
    [
      [0, 'bubble-damn-kids'],
      [500, 'hidden BubbleDamnKids'],
    ],
  ],
  [
    'good-kitty-bubble',
    'say',
    500,
    null,
    [
      [0, 'bubble-good-kitty'],
      [500, 'hidden BubbleGoodKitty'],
    ],
  ],
  [
    'here-kitty-bubble',
    'say',
    500,
    null,
    [
      [0, 'bubble-here-kitty'],
      [500, 'hidden BubbleHereKitty'],
    ],
  ],
  [
    'girl-name-bubble',
    'say',
    500,
    null,
    [
      [0, 'bubble-candy'],
      [500, 'hidden BubbleCandy'],
    ],
  ],
];

test('every shipped unit has a motion check', () => {
  assert.deepEqual(new Set(movements.map(([unit]) => unit)), new Set(Object.keys(unitKinds)));
});

for (const [unit, method, duration, travel, changes] of movements) {
  test(`${unit} ${method} keeps its drawings, timing and motion in both directions`, () => {
    const { clips } = capture({ unit, method });

    assert.deepEqual(
      clips.map((c) => c.direction),
      ['right', 'left'],
    );

    for (const { direction, frames } of clips) {
      const last = frames.at(-1);
      const sign = direction === 'left' ? -1 : 1;
      const actual = [];
      let previous;

      for (const frame of frames) {
        const { image, ms, pose, mirrored } = frame;
        const drawing = image?.split('/').at(-1) ?? `hidden ${pose}`;
        const backward = image && mirrored !== (sign < 0 && !unit.endsWith('-bubble'));
        const row = backward ? [drawing, true] : [drawing];

        if (!previous || previous.drawing !== drawing || previous.backward !== backward) {
          actual.push([Math.round(ms), ...row]);
          previous = { drawing, backward };
        }
      }

      assert.deepEqual(actual, changes, `${direction} drawing changes (ms)`);
      assert.equal(Math.round(last.ms), duration, 'duration (ms)');

      if (travel !== null) {
        assert.equal(last.left, frames[0].left + sign * travel, 'travel');
      }

      if (unit.endsWith('-bubble')) {
        const rise = { 'nice-dog-bubble': 8, 'exclamation-bubble': 0 }[unit] ?? 16;

        assert.equal(frames[0].top - frames.at(-2).top, rise, 'how far the words rise');
      } else if (travel !== null) {
        checkAlignment(unit, frames, sign);
      }
    }
  });
}

// Use the opaque extent of the artwork. Recolouring the sprite is harmless.
// The Gorilla rocks on his knuckles and the Bulldog actually leaves the ground.
function checkAlignment(unit, frames, sign) {
  const floor = frames.map((frame) => frame.lowest);
  const bounce = { gorilla: 2, bulldog: 4, cat: 4, 'flying-heart': 2 };

  assert.equal(
    Math.max(...floor) - Math.min(...floor),
    bounce[unit] ?? 0,
    'change in ground contact',
  );

  for (const [i, frame] of frames.entries()) {
    if (!i) {
      continue;
    }

    const previous = frames[i - 1];
    const where = `${previous.image} to ${frame.image} at ${Math.round(frame.ms)} ms`;

    assert.ok((frame.center - previous.center) * sign >= -2, `backwards jump from ${where}`);
    // The heart's pictures are tall to show in proportion, so its wing tips sweep further.
    const rise = unit === 'flying-heart' ? 7 : unit === 'bulldog' || unit === 'cat' ? 3 : 2;

    assert.ok(previous.highest - frame.highest <= rise, `sudden rise from ${where}`);
  }
}
