import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const evidenceRevision = '30da342def0e045a49adff4ea7f76b03e1b8fe8d';
const expectedDigest = 'c99cee1dca134e8a2104febf7764bfaf9f0aac26a8b3f453edd88c2de59aba5a';
const karateDigest = 'd3d6b4de4e4fe4fb70dbf0b24f44bc3f9ce0ad3df9056fe56db18e92c13ffb44';
const contractVersion = 1;
const profiles = ['cga', 'ega'];
const framesPerInterval = 32;
const digestPattern = /^[A-Za-z0-9+/]{43}=$/;
// Canonical JSON of the tagged recorder's ordered inputs and accepted draw counts.
// A different control edge, entry seed or shortened tape requires a new evidence revision.
const inputDigest = '5ea7bcbfa5c1cc1f7ea8586ed888908bb7a9c2248cb5f6b820870fa1c95055af';

function manifestDigest(tapes) {
  const manifest = tapes.map(({ input, randomRequests }) => ({ input, randomRequests }));
  const json = JSON.stringify(manifest, (_key, value) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.fromEntries(
        Object.keys(value)
          .sort()
          .map((key) => [key, value[key]]),
      );
    }

    return value;
  });

  return createHash('sha256').update(json).digest('hex');
}

export function validateReplayContract(contract) {
  assert.equal(contract.version, contractVersion, 'Unsupported replay contract version');
  assert.equal(contract.evidenceRevision, evidenceRevision, 'Unexpected replay evidence revision');
  assert.ok(Array.isArray(contract.tapes), 'Missing replay tapes');
  assert.equal(contract.tapes.length, 23, 'Expected all 23 tagged tapes');
  assert.equal(
    manifestDigest(contract.tapes),
    inputDigest,
    'Tagged replay inputs or draw counts differ',
  );

  for (const { input, randomRequests, observations } of contract.tapes) {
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

        if (input.id === 'karate-followup') {
          assert.equal(interval.timing, null, `${label}: karate has no timing baseline`);
        } else {
          assert.ok(
            Number.isSafeInteger(interval.timing?.tick) && interval.timing.tick >= 0,
            `${label}: clock tick`,
          );
          assert.match(interval.timing.audio, digestPattern, `${label}: audio digest`);
          assert.match(
            interval.timing.presentations,
            digestPattern,
            `${label}: presentation digest`,
          );
        }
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

async function readFrozenFixture(path, digest) {
  const fixture = await readFile(path);

  assert.equal(
    createHash('sha256').update(fixture).digest('hex'),
    digest,
    `Changed tagged fixture ${path}`,
  );

  return JSON.parse(fixture);
}

// Only the producer needs the pristine checkout. The candidate can consume this JSON text
// in another process or on another machine with its native build and replay harness.
export async function exportReplayContract(referenceRoot, captures) {
  const path = (file) => join(referenceRoot, 'tests', file);
  const { scenarios, entryState } = await import(pathToFileURL(path('replays/scenarios.mjs')).href);
  const expected = await readFrozenFixture(path('replays/expected.json'), expectedDigest);
  const karate = await readFrozenFixture(path('fixtures/karate-followup.json'), karateDigest);
  const tapes = [];
  const labels = [];

  for (const scenario of [...scenarios, karate]) {
    const input = tapeInput(scenario, entryState);
    const frozen = input.id === karate.id ? karate : expected[input.id];
    const observations = {};

    for (const profile of profiles) {
      const label = `${input.id}/${profile}`;
      const capture = captures[label];

      labels.push(label);
      assert.ok(capture, `${label}: missing original capture`);
      assert.ok(Array.isArray(capture.random), `${label}: missing original random tape`);
      assert.equal(capture.random.length, frozen.random.length, `${label}: random request count`);

      for (const [index, draw] of capture.random.entries()) {
        const expectedDraw = frozen.random[index];

        assert.deepEqual(
          draw,
          expectedDraw,
          `${label}: original random request ${index + 1} at frame ${expectedDraw[0]}`,
        );
      }

      assert.ok(Array.isArray(capture.intervals), `${label}: missing original intervals`);
      assert.equal(
        capture.intervals.length,
        frozen.intervals.length,
        `${label}: original interval count`,
      );
      observations[profile] = {
        random: capture.random,
        intervals: capture.intervals.map(({ frame, state, pixels }, index) => {
          const baseline = frozen.intervals[index];
          const where = `${label}: original interval ${index + 1} ending at frame ${baseline.frame}`;

          assert.equal(frame, baseline.frame, `${where}: frame`);
          assert.equal(state, baseline.state, `${where}: session and actor state`);
          assert.equal(pixels, baseline[profile].pixels, `${where}: visible pixels`);

          return {
            frame,
            state,
            pixels,
            timing:
              input.id === karate.id
                ? null
                : {
                    tick: baseline.tick,
                    audio: baseline.audio,
                    presentations: baseline[profile].presentations,
                  },
          };
        }),
      };
    }

    tapes.push({ input, randomRequests: frozen.random.length, observations });
  }

  assert.deepEqual(Object.keys(captures).sort(), labels.sort(), 'Unexpected original capture set');
  const contract = { version: contractVersion, evidenceRevision, tapes };

  validateReplayContract(contract);

  return JSON.stringify(contract);
}
