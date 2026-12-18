import assert from 'node:assert/strict';
import { setScrollGate } from './adapters/engine-views.mjs';
import { assignPlayerState } from './adapters/session-probe.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { runSession } from './adapters/street-game-fixture.mjs';
import { bringIn, statesOf } from './adapters/street-units.mjs';
import { replay } from './replays/controller.mjs';
import { entryState, scenarios } from './replays/scenarios.mjs';

const random = JSON.parse(readFileSync(new URL('./replays/random.json', import.meta.url)));
const { tapes } = JSON.parse(readFileSync(new URL('./replays/baseline.json', import.meta.url)));

// The camera's samples on two streets, as the game plays them: each digest covers the observations below.
const before = {
  1: {
    prefill: 'e7e75ac857f3c248d526ae6513a5f37d53278260b1dc2f28939b9b8f307e4728',
    trace: 'ccffcd2fcc42f9288dc1855c8e53338912e199a7ae00104e57861699224db75d',
    gates: [
      [1, 40, 'scrolling'],
      [280, 81, 'encounter-paused'],
      [444, 82, 'scrolling'],
      [835, 116, 'background-held'],
      [906, 40, 'scrolling'],
    ],
  },
  6: {
    prefill: '10f331102b82198793872c0045dc74c1049c9d18a5fc17826c2f545d693a2314',
    trace: '4158ce04fb3f369b4f734421601683791c400f3ac95228c18ee8c4d9b8a036de',
    gates: [
      [1, 80, 'scrolling'],
      [249, 116, 'background-held'],
      [275, 40, 'scrolling'],
    ],
  },
};

function cameraSample(game) {
  const camera = game.camera;

  return [
    camera.worldColumn,
    camera.phaseUnits,
    camera.stepUnits,
    camera.follow,
    game.stage.encounter.scrollGate,
    game.session.active.checkpoint,
    statesOf(game).map(({ role, x, blow }) => [role, x, blow.strikerAnchorX]),
  ];
}

function writeSample(hash, value) {
  hash.update(JSON.stringify(value)).update('\n');
}

for (const level of [1, 6]) {
  const scenario = scenarios.find((scenario) => scenario.id === `ending-${level}`);

  test(`street ${level} prefill presents all 40 columns and partner positions`, async () => {
    const seen = [];
    const hash = createHash('sha256');

    await runSession((name, game) => {
      if (name === 'menu.ready') {
        game.keyboard.press('Digit3', '3');
      } else if (name === 'stage.setup') {
        assignPlayerState(game.session.active, entryState(scenario));
      } else if (name === 'frame.after' && game.camera.stepUnits === 8) {
        const sample = cameraSample(game);

        seen.push(sample[0]);
        assert.equal(game.camera.view.left, (sample[0] - 40) * 8);
        writeSample(hash, sample);
      }

      return name === 'stage.enter';
    });
    const origin = level === 1 ? 0 : 40;

    assert.deepEqual(
      seen,
      Array.from({ length: 40 }, (_, i) => origin + i + 1),
    );
    assert.equal(hash.digest('hex'), before[level].prefill);
  });

  test(`street ${level} camera follows the recorded controls, gates and ordered random draws`, async () => {
    const hash = createHash('sha256');
    const gates = [];
    const tape = random[scenario.id];
    const recorded = tapes[scenario.id].intervals;
    let draw = 0;
    let interval = 0;
    let previous;

    await replay(
      scenario,
      (frame, limit) => {
        const [at, bound, value] = tape[draw++];

        assert.deepEqual([frame, limit], [at, bound]);
        writeSample(hash, ['draw', frame, limit, value]);

        return value;
      },
      (observed) => {
        const expected = recorded[interval++];

        assert.deepEqual(
          [observed.frame, observed.tick, observed.ownState, observed.audio],
          [expected.frame, expected.tick, expected.state, expected.audio],
        );
      },
      (frame, game) => {
        const sample = cameraSample(game);

        writeSample(hash, [frame, ...sample]);
        const gate = game.stage.encounter.scrollGate;

        if (gate !== previous) {
          gates.push([frame, sample[0], gate]);
          previous = gate;
        }
      },
    );
    assert.equal(draw, tape.length);
    assert.equal(interval, recorded.length);
    assert.deepEqual(gates, before[level].gates);
    assert.equal(hash.digest('hex'), before[level].trace);
  });
}

test('camera speed requests retain both hysteresis bands and apply whole-column pulses', () => {
  const game = createGame();
  const player = game.units.player;
  const observed = [];

  for (const x of [187, 188, 189, 190, 190, 204, 205, 205, 203, 202, 188, 187, 255, 256, 0, 0]) {
    player.x = x;
    game.camera.followPlayer(player.x);
    observed.push([game.camera.follow, game.camera.stepUnits]);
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
  const world = game.stage;

  game.camera.phaseUnits = 7;
  game.response.clear();

  // Three in the street and one that has left it: the camera carries only those who are there.
  const gone = bringIn(game, 'bomb').state;

  game.units.leave(gone);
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
    setScrollGate(game.stage.encounter, gate);
    game.camera.stepUnits = step;
    world.advanceCamera();
    events.push([
      game.camera.worldColumn,
      game.camera.phaseUnits,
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
