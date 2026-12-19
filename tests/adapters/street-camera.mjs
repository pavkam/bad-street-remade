import { recordedName } from './recorded/names.mjs';
import assert from 'node:assert/strict';
import { assignPlayerState } from './session-probe.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runSession } from './street-game-fixture.mjs';
import { statesOf } from './street-units.mjs';
import { replay } from '../replays/controller.mjs';
import { entryState, scenarios } from '../replays/scenarios.mjs';

const random = JSON.parse(readFileSync(new URL('../replays/random.json', import.meta.url)));
const { tapes } = JSON.parse(readFileSync(new URL('../replays/baseline.json', import.meta.url)));

function cameraSample(game) {
  const camera = game.playfield.camera;

  return [
    camera.worldColumn,
    camera.phaseUnits,
    camera.stepUnits,
    camera.follow,
    game.playfield.encounter.state.scrollGate,
    game.session.active.checkpoint,
    statesOf(game).map(({ role, x, blow }) => [recordedName(role), x, blow.strikerAnchorX]),
  ];
}

function writeSample(hash, value) {
  hash.update(JSON.stringify(value)).update('\n');
}

function ending(level) {
  return scenarios.find((scenario) => scenario.id === `ending-${level}`);
}

export async function prefill(level) {
  const scenario = ending(level);
  const seen = [];
  const hash = createHash('sha256');

  await runSession((name, game) => {
    if (name === 'menu.ready') {
      game.keyboard.press('Digit3', '3');
    } else if (name === 'stage.setup') {
      assignPlayerState(game.session.active, entryState(scenario));
    } else if (name === 'frame.after' && game.playfield.camera.stepUnits === 8) {
      const sample = cameraSample(game);

      seen.push(sample[0]);
      assert.equal(game.playfield.camera.view.left, (sample[0] - 40) * 8);
      writeSample(hash, sample);
    }

    return name === 'stage.enter';
  });
  const origin = level === 1 ? 0 : 40;

  assert.deepEqual(
    seen,
    Array.from({ length: 40 }, (_, i) => origin + i + 1),
  );

  return hash.digest('hex');
}

export async function follow(level) {
  const scenario = ending(level);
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
      const gate = game.playfield.encounter.state.scrollGate;

      if (gate !== previous) {
        gates.push([frame, sample[0], gate]);
        previous = gate;
      }
    },
  );
  assert.equal(draw, tape.length);
  assert.equal(interval, recorded.length);

  return { gates, trace: hash.digest('hex') };
}

export async function captureStreetCamera() {
  const samples = {};

  for (const level of [1, 6]) {
    samples[level] = { prefill: await prefill(level), trace: (await follow(level)).trace };
  }

  return samples;
}
