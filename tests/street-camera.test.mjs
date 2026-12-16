import assert from 'node:assert/strict';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { setScrollGate } from './adapters/engine-views.mjs';
import { kindNumber } from './adapters/recorded/kind-numbers.mjs';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { hitResponseOf } from './adapters/recorded/dos-hit-response.mjs';
import { assignPlayerState } from './adapters/session-probe.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { runSession } from './adapters/street-game-fixture.mjs';
import { replay } from './replays/controller.mjs';
import { assertPictures } from './replays/composition-exceptions.mjs';
import { entryState, scenarios } from './replays/scenarios.mjs';
import { ORIGINAL_STREETS } from '../dist/scenarios/original-streets.js';
import { withSceneryDraws } from './adapters/recorded/dos-scenery-draws.mjs';
import { RECORDED_HALF } from './graphics.mjs';

const random = JSON.parse(readFileSync(new URL('./replays/random.json', import.meta.url)));
const { records } = JSON.parse(
  readFileSync(new URL('./replays/observations.json', import.meta.url)),
);

// Captured before the camera migration at 52a2bcb; the digests were re-recorded from the code before
// the hit-phase fields were removed, with those two fields left out of each sample. Each digest covers the
// chronological observations below. The independent DOS/Canvas replay fixture
// still checks the complete displays, ticks, game state, speaker and random tape.
const before = {
  1: {
    prefill: '4ebe73f75c10a8014c80b469943e9dd922c007223b97c62e0a73aa560193d6b1',
    trace: 'b160498015c45b29dacfee76a0e7d3df2774bc48f3b67518468adf9b80f05b93',
    gates: [
      [1, 40, 'scrolling'],
      [280, 81, 'encounter-paused'],
      [444, 82, 'scrolling'],
      [835, 116, 'background-held'],
      [906, 40, 'scrolling'],
    ],
  },
  6: {
    prefill: 'a7d3d9d411f8a78b0eab1e130267c2c4696ea7aa65358d0543c330efb26fd133',
    trace: 'c6197aec0d78e8802688f719774f37da84e6d57ec0177d9695d32809950d824d',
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
    camera.requestedUnitsPerUpdate,
    game.stage.encounter.scrollGate,
    game.session.active.checkpoint,
    game.entities.items.map((actor) =>
      actor.role === undefined
        ? null
        : [kindNumber(actor.role), actor.x, actor.blow.strikerAnchorX],
    ),
  ];
}

function writeSample(hash, value) {
  hash.update(JSON.stringify(value)).update('\n');
}

for (const level of [1, 6]) {
  const scenario = scenarios.find((scenario) => scenario.id === `ending-${level}`);

  test(`street ${level} prefill presents all 40 columns and linked actor positions`, async () => {
    const seen = [];
    const hash = createHash('sha256');

    await runSession((name, game) => {
      if (name === 'menu.ready') {
        game.keyboard.press('Digit4', '4');
      } else if (name === 'stage.setup') {
        assignPlayerState(game.components.session.active, entryState(scenario));
      } else if (name === 'frame.after' && game.components.camera.stepUnits === 8) {
        const sample = cameraSample(game.components);

        seen.push(sample[0]);
        assert.equal(game.components.camera.viewportLeftUnits, (sample[0] - 40) * 8);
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
    const original = records[`${scenario.id}/${RECORDED_HALF}`].intervals;
    let draw = 0;
    let interval = 0;
    let firstFrame = 1;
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
        const expected = original[interval++];

        for (const key of ['frame', 'tick', 'state', 'audio']) {
          assert.deepEqual(observed[key], expected[key], key);
        }

        assertPictures(assert, scenario.id, firstFrame, observed, expected, `interval ${interval}`);
        firstFrame = observed.frame + 1;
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
    assert.equal(interval, original.length);
    assert.deepEqual(gates, before[level].gates);
    assert.equal(hash.digest('hex'), before[level].trace);
  });
}

test('camera speed requests retain both hysteresis bands and apply whole-column pulses', () => {
  const game = new GameComponents();
  const player = game.entities.player;
  const observed = [];

  for (const x of [187, 188, 189, 190, 190, 204, 205, 205, 203, 202, 188, 187, 255, 256, 0, 0]) {
    player.x = x;
    game.camera.followPlayer(player.x);
    observed.push([game.camera.requestedUnitsPerUpdate, game.camera.stepUnits]);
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

test('a pending hit draws four samples on each scenery command, in shared combat RNG order', () => {
  const bounds = [];
  const game = withSceneryDraws(
    new GameComponents(
      (limit) => {
        bounds.push(limit);

        return (bounds.length * 7 + 9) % limit;
      },
      { panoramas: BUNDLED_ARTWORK.panoramas },
    ),
  );

  game.session.active.streetId = 1;
  game.background.enterStreet(ORIGINAL_STREETS[0]);
  hitResponseOf(game.renderer).request(3);
  game.randomInteger(17);
  game.background.holdAtStreetEnd();
  game.randomInteger(5);
  game.background.advanceCamera();
  assert.deepEqual(bounds, [17, ...Array(20).fill(100), 5]);
  game.renderer.response.clear();
  game.background.holdAtStreetEnd();
  assert.equal(bounds.length, 22);
});

test('partial camera steps preserve columns and actor positions through a pause at the last pixel', () => {
  const game = new GameComponents();
  const world = game.background;

  game.camera.phaseUnits = 7;
  game.renderer.response.clear();

  for (const [slot, x, anchor] of [
    [0, 0, 0],
    [1, 256, 1],
    [2, 511, 255],
    [3, 17, 19],
  ]) {
    Object.assign(game.entities.items[slot], {
      role: slot === 3 ? undefined : EntityKind.Player,
      x,
      blow: { ...game.entities.items[slot].blow, strikerAnchorX: anchor },
    });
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
      game.entities.items.slice(0, 4).map((actor) => [actor.x, actor.blow.strikerAnchorX]),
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
