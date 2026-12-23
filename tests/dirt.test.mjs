import assert from 'node:assert/strict';
import test from 'node:test';
import { dirt } from '../dist/playfield/dirt.js';
import { DUSTED } from '../dist/units/enemies/index.js';
import { unitPoses } from '../dist/units/families.js';

const { poses } = unitPoses.player;

const pictures = new Map(
  [
    ['player/dirt-in-face-first', 32, 28],
    ['player/dirt-in-face-second', 32, 28],
    ['player/dirt-in-face-third', 32, 28],
    ['player/dirt-in-face-fourth', 32, 28],
    ['player/dirt-spray-first', 20, 12],
    ['player/dirt-spray-second', 36, 24],
    ['player/dirt-spray-third', 44, 30],
  ].map(([name, width, height]) => [name, { name, width, height }]),
);

/** A street with the player and one thug, and everything drawn on it. */
function street({ scuffing = false, dusted = false, mirrored = false } = {}) {
  const player = {
    state: { shownPose: scuffing ? poses.DustKickScuff : poses.FightingStance },
    control: { lastSelection: null },
  };
  const thug = {
    state: { shownPose: { image: 'thug/recoil' } },
    control: {
      lastSelection: { identity: { kind: 'intent', name: dusted ? DUSTED : 'impact:Light' } },
    },
  };
  const heads = new Map([
    [player, { left: 100, top: 144, width: 40, height: 84, x: 100, mirrored }],
    [thug, { left: 200, top: 150, width: 44, height: 78, x: 200, mirrored: true }],
  ]);
  const drawn = [];
  const effect = dirt({
    units: { present: () => [player, thug], player: player.state, unitOf: () => player },
    pictures,
  });

  return {
    drawn,
    at(timeMs) {
      drawn.length = 0;
      effect.draw(
        {
          draw: (left, top, picture, options) =>
            drawn.push({ name: picture.name, left, top, ...options }),
        },
        (unit) => heads.get(unit),
        { left: 0, top: 0 },
        timeMs,
      );

      return drawn;
    },
  };
}

test('nothing is drawn while nobody kicks and nobody is blinded', () => {
  assert.deepEqual(street().at(0), []);
});

test('a blinded head has a cloud of grit round it, four pictures turning over', () => {
  const scene = street({ dusted: true });
  const names = [0, 111, 222, 333, 444].map((timeMs) => scene.at(timeMs)[0].name);

  assert.deepEqual(names, [
    'player/dirt-in-face-first',
    'player/dirt-in-face-second',
    'player/dirt-in-face-third',
    'player/dirt-in-face-fourth',
    'player/dirt-in-face-first',
  ]);

  const [cloud] = scene.at(0);

  // Centred over the picture it covers, a little above its top.
  assert.equal(cloud.left + cloud.width / 2, 200 + 44 / 2);
  assert.ok(cloud.top < 150 && cloud.top + cloud.height > 150);
});

test('the cloud is gone the moment the reaction is', () => {
  assert.deepEqual(street({ dusted: false }).at(500), []);
});

test('the spray leaves the toe of the boot the way he faces, once, and is spent', () => {
  const right = street({ scuffing: true });
  const first = right.at(1000)[0];

  assert.equal(first.name, 'player/dirt-spray-first');
  assert.equal(first.left, 140, 'ahead of him');
  assert.equal(first.top + first.height, 228, 'from the street');
  assert.equal(right.at(1060)[0].name, 'player/dirt-spray-second');
  assert.equal(right.at(1120)[0].name, 'player/dirt-spray-third');
  assert.deepEqual(right.at(1400), [], 'spent while the foot is still out');

  const left = street({ scuffing: true, mirrored: true }).at(0)[0];

  assert.equal(left.left + left.width, 100, 'behind his back is ahead when he faces left');
  assert.equal(left.mirrored, true);
});
