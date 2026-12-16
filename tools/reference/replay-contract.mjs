import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { assertTapeInput } from '../../tests/replays/tape-input.mjs';

const contractVersion = 2;
// The recordings from DOS hold both original graphics modes; the game has one look (#1151), so the
// contract carries, and the candidate is compared with, the EGA half.
const profiles = ['ega'];
const framesPerInterval = 32;
const digestPattern = /^[A-Za-z0-9+/]{43}=$/;

export function validateReplayContract(contract) {
  assert.equal(contract.version, contractVersion, 'Unsupported replay contract version');
  assert.ok(Array.isArray(contract.tapes) && contract.tapes.length > 0, 'Missing replay tapes');
  assert.equal(contract.tapes.length, contract.tapeCount, 'Incomplete replay tape set');
  const ids = new Set();

  for (const { input, randomRequests, observations } of contract.tapes) {
    assert.ok(
      typeof input.id === 'string' && input.id.length && !ids.has(input.id),
      'Missing or duplicate tape ID',
    );
    ids.add(input.id);
    assertTapeInput(input, { exact: true });
    assert.ok(Number.isSafeInteger(input.frames) && input.frames > 0, `${input.id}: frame count`);
    assert.ok(Array.isArray(input.menuKeys) && input.menuKeys.length > 0, `${input.id}: menu keys`);
    assert.ok(
      input.firstEntry && typeof input.firstEntry === 'object' && !Array.isArray(input.firstEntry),
      `${input.id}: first stage setup`,
    );
    assert.ok(Array.isArray(input.inputs), `${input.id}: input edges`);
    assert.deepEqual(Object.keys(observations).sort(), profiles, `${input.id}: graphics profiles`);

    for (const profile of profiles) {
      const where = `${input.id}/${profile}`;
      const { random, intervals } = observations[profile];

      assert.ok(Array.isArray(random), `${where}: missing random tape`);
      assert.equal(random.length, randomRequests, `${where}: random request count`);
      let previousFrame = 0;

      for (const [index, draw] of random.entries()) {
        const location = `${where}: invalid random request ${index + 1}`;

        assert.ok(Array.isArray(draw) && draw.length === 3, location);
        const [frame, bound, result] = draw;
        const valid =
          draw.every(Number.isSafeInteger) &&
          frame >= previousFrame &&
          frame < input.frames &&
          bound > 0 &&
          result >= 0 &&
          result < bound;

        assert.ok(valid, location);
        previousFrame = frame;
      }

      assert.ok(Array.isArray(intervals), `${where}: missing intervals`);
      assert.equal(
        intervals.length,
        Math.ceil(input.frames / framesPerInterval),
        `${where}: interval count`,
      );

      for (const [index, interval] of intervals.entries()) {
        const frame = Math.min((index + 1) * framesPerInterval, input.frames);
        const label = `${where}, interval ending at frame ${frame}`;

        assert.equal(interval.frame, frame, label);
        assert.match(interval.state, digestPattern, `${label}: state digest`);
        assert.match(interval.pixels, digestPattern, `${label}: pixel digest`);

        assert.ok(
          Number.isSafeInteger(interval.tick) && interval.tick >= 0,
          `${label}: clock tick`,
        );
        assert.match(interval.audio, digestPattern, `${label}: audio digest`);
        assert.match(interval.presentations, digestPattern, `${label}: presentation digest`);
      }
    }
  }
}

// Reproduce the menu keys in dos-verification-v1's capture-original.mjs. The tagged
// entryState function supplies every write made at the first stage.setup boundary.
function tapeInput(scenario, entryState) {
  const { id, name, level, checkpoint, frames, inputs, finishSpawnSchedule } = scenario;
  const menuSteps = checkpoint === 0 && level <= 3 ? level - 1 : 0;

  return {
    id,
    name,
    level,
    checkpoint,
    frames,
    menuKeys: [...Array(menuSteps).fill('Digit1'), 'Digit4'],
    firstEntry: entryState(scenario),
    inputs,
    finishSpawnSchedule: finishSpawnSchedule ?? null,
  };
}

// The runner verifies the checkout and may supply its revision as provenance. Only the
// producer reads the checkout. The candidate consumes JSON in its own build.
export async function exportReplayContract(
  referenceRoot,
  captures,
  evidenceRevision,
  extraTapes = [],
) {
  assert.equal(captures.version, 1, 'Unsupported reference observations');
  const path = (file) => join(referenceRoot, 'tests', file);
  const { scenarios, entryState } = await import(pathToFileURL(path('replays/scenarios.mjs')).href);
  const expected = JSON.parse(await readFile(path('replays/expected.json'), 'utf8'));
  const karate = JSON.parse(await readFile(path('fixtures/karate-followup.json'), 'utf8'));
  const tapes = [];
  const labels = [];

  assert.deepEqual(
    Object.keys(expected).sort(),
    scenarios.map(({ id }) => id).sort(),
    'Tagged scenario and fixture sets differ',
  );

  for (const scenario of [...scenarios, karate]) {
    const input = tapeInput(scenario, entryState);
    const frozen = input.id === karate.id ? karate : expected[input.id];
    const observations = {};

    for (const profile of profiles) {
      const label = `${input.id}/${profile}`;
      const record = captures.records[label];

      labels.push(label);
      assert.ok(record, `${label}: missing original capture`);
      observations[profile] = { random: frozen.random, intervals: record.intervals };
    }

    tapes.push({ input, randomRequests: frozen.random.length, observations });
  }

  // Candidate-side tapes were recorded by observations/extra.mjs: pixels, state and random requests on
  // the original, clock, presentations and speaker requests from the tag's controller. Their input is
  // the tape itself, because the tag knows nothing about them.
  for (const input of extraTapes) {
    const random = captures.random?.[input.id];
    const observations = {};

    assert.ok(random, `${input.id}: missing original random requests`);

    for (const profile of profiles) {
      const label = `${input.id}/${profile}`;
      const record = captures.records[label];

      labels.push(label);
      assert.ok(record, `${label}: missing original capture`);
      observations[profile] = { random, intervals: record.intervals };
    }

    tapes.push({
      input: { ...input, finishSpawnSchedule: input.finishSpawnSchedule ?? null },
      randomRequests: random.length,
      observations,
    });
  }

  assert.deepEqual(
    Object.keys(captures.records)
      .filter((label) => profiles.includes(label.slice(label.lastIndexOf('/') + 1)))
      .sort(),
    labels.sort(),
    'Unexpected original capture set',
  );
  const contract = { version: contractVersion, evidenceRevision, tapeCount: tapes.length, tapes };

  validateReplayContract(contract);

  return JSON.stringify(contract);
}
