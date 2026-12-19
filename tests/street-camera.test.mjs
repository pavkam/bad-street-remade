import { unitMotion } from '../dist/playfield/motion.js';
import assert from 'node:assert/strict';
import { setScrollGate } from './adapters/engine-views.mjs';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { bringIn } from './adapters/street-units.mjs';
import { follow, prefill } from './adapters/street-camera.mjs';

const before = JSON.parse(readFileSync(new URL('./fixtures/street-camera.json', import.meta.url)));
// Gate transitions remain independent of the recorded position digests.
const expected = {
  1: {
    gates: [
      [1, 40, 'scrolling'],
      [280, 81, 'encounter-paused'],
      [444, 82, 'scrolling'],
      [835, 116, 'background-held'],
      [906, 40, 'scrolling'],
    ],
  },
  6: {
    gates: [
      [1, 80, 'scrolling'],
      [249, 116, 'background-held'],
      [275, 40, 'scrolling'],
    ],
  },
};

for (const level of [1, 6]) {
  test(`street ${level} prefill presents all 40 columns and partner positions`, async () => {
    assert.equal(await prefill(level), before[level].prefill);
  });

  test(`street ${level} camera follows the recorded controls, gates and ordered random draws`, async () => {
    const { gates, trace } = await follow(level);

    assert.deepEqual(gates, expected[level].gates);
    assert.equal(trace, before[level].trace);
  });
}

test('camera speed requests retain both hysteresis bands and apply whole-column pulses', () => {
  const game = createGame();
  const player = game.playfield.units.player;
  const observed = [];

  for (const x of [187, 188, 189, 190, 190, 204, 205, 205, 203, 202, 188, 187, 255, 256, 0, 0]) {
    player.x = x;
    game.playfield.camera.followPlayer(player.x);
    observed.push([game.playfield.camera.follow, game.playfield.camera.stepUnits]);
  }

  assert.deepEqual(observed, [
    [0, 0],
    [0, 0],
    [0, 0],
    [1, 8],
    [1, 0],
    [1, 8],
    [2, 0],
    [2, 8],
    [2, 0],
    [1, 8],
    [1, 0],
    [0, 0],
    [1, 8],
    [2, 0],
    [1, 8],
    [0, 0],
  ]);
});

test('partial camera steps preserve columns and actor positions through a pause at the last pixel', () => {
  const game = createGame();
  const motion = unitMotion(game.playfield.units, game.playfield.camera);

  game.playfield.camera.phaseUnits = 7;
  game.playfield.camera.cancelShake();

  // Three in the street and one that has left it: the camera carries only those who are there.
  const gone = bringIn(game, 'bomb').state;

  game.playfield.units.leave(gone);
  const states = [
    bringIn(game, 'player').state,
    bringIn(game, 'mafioso-from-right').state,
    bringIn(game, 'mafioso-from-left').state,
    gone,
  ];

  for (const [at, [x, anchor]] of [
    [0, 0],
    [256, 1],
    [511, 255],
    [17, 19],
  ].entries()) {
    Object.assign(states[at], { x, blow: { ...states[at].blow, strikerAnchorX: anchor } });
  }

  const events = [];

  for (const [step, gate] of [
    [1, 'scrolling'],
    [2, 'scrolling'],
    [4, 'scrolling'],
    [1, 'encounter-paused'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [2, 'background-held'],
    [2, 'scrolling'],
    [3, 'scrolling'],
    [8, 'scrolling'],
    [0, 'scrolling'],
  ]) {
    setScrollGate(game.playfield.encounter.state, gate);
    game.playfield.camera.stepUnits = step;
    motion.scroll(game.playfield.scrolling);
    events.push([
      game.playfield.camera.worldColumn,
      game.playfield.camera.phaseUnits,
      states.map((state) => [state.x, state.blow.strikerAnchorX]),
    ]);
  }

  assert.deepEqual(
    events.map((event) => event.slice(0, 2)),
    [
      [0, 6],
      [0, 4],
      [0, 0],
      [0, 0],
      [1, 7],
      [1, 6],
      [1, 5],
      [1, 4],
      [1, 3],
      [1, 2],
      [1, 1],
      [1, 0],
      [1, 0],
      [2, 6],
      [2, 3],
      [3, 3],
      [3, 3],
    ],
  );
  assert.deepEqual(events[0][2], [
    [511, 255],
    [255, 0],
    [510, 254],
    [17, 19],
  ]);
  assert.deepEqual(events.at(-1)[2], [
    [484, 228],
    [228, 229],
    [483, 227],
    [17, 19],
  ]);
});
