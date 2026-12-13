import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { openArchive } from './original-street.mjs';

const { values } = parseArgs({ options: { archive: { type: 'string' } } });
assert.ok(values.archive, 'Supply --archive <prepared dos-verification-v1 checkout>');
const archive = resolve(values.archive);
const create = await openArchive(archive);
execFileSync(
  'git',
  [
    'diff',
    '--quiet',
    'HEAD',
    '--',
    'tests/replays/scenarios.mjs',
    'tests/replays/ending-routes.mjs',
  ],
  { cwd: archive },
);
const { entryState } = await import(pathToFileURL(resolve(archive, 'tests/replays/scenarios.mjs')));
const original = JSON.parse(
  readFileSync(new URL('../../tests/fixtures/street-hit-cues.json', import.meta.url)),
);

function capture(level, checkpoint, graphics) {
  const { game, bios } = create(graphics);
  const { state, memory } = game;
  const entry = entryState({ level, checkpoint });
  const samples = [];
  const complete = Symbol('third held frame');
  let menuSteps = checkpoint === 0 && level <= 3 ? level - 1 : 0;
  let column;
  let visits;
  let draws;
  let previousResponse;
  let held = 0;

  game.beforePoint = () => {
    switch (game.registers.ip) {
      case 0xe84:
        bios.keys.push(menuSteps-- > 0 ? 0x0231 : 0x0534);
        break;
      case 0x5b9:
        for (const [key, field] of [
          ['variant', 'stageVariant'],
          ['progress', 'stageProgress'],
          ['completionCountdown', 'stageCompletionCountdown'],
        ]) {
          if (entry[key] !== undefined) {
            state[field].value = entry[key];
          }
        }
        for (const [key, address] of [
          ['difficulty', 0x7620],
          ['stageTens', 0x1028],
          ['stageOnes', 0x1029],
        ]) {
          if (entry[key] !== undefined) {
            memory.write8(0x1000, address, entry[key]);
          }
        }
        break;
      case 0x1da6:
        // Arm a hit only for this call to the original scenery interpreter.
        column = state.worldColumn.value;
        visits = 0;
        draws = 0;
        previousResponse = state.rendererResponseCount.value;
        state.rendererResponseCount.value = 3;
        if (samples.length >= 40) {
          state.cameraScrollStep.value = samples.length % 2 ? 8 : 0;
        }
        break;
      case 0x1fe7:
        if (previousResponse !== undefined) {
          visits++;
        }
        break;
      case 0x82:
        if (previousResponse !== undefined) {
          assert.equal(state.randomBoundOrResult.value, 100);
          draws++;
        }
        break;
      case 0x1da9:
        state.rendererResponseCount.value = previousResponse;
        previousResponse = undefined;
        break;
      case 0x1db1: {
        assert.equal(draws, visits * 4);
        const end = memory.read8(0x1000, 0x7588) === 255;
        samples.push([column, visits, end]);
        if (end && ++held === 3) {
          throw complete;
        }
        if (samples.length === 40) {
          // Extend the genuine prefill loop through the final street hold.
          memory.write8(0x1000, 0x1dc5, 255);
        }
        assert.ok(samples.length < 550);
        break;
      }
    }
  };
  assert.throws(
    () => {
      for (let slice = 0; slice < 100 && !game.halted; slice++) {
        game.run(5000000);
      }
    },
    (error) => error === complete,
  );
  return createHash('sha256').update(JSON.stringify(samples)).digest('hex');
}

for (const graphics of ['cga', 'ega']) {
  for (let level = 1; level <= 10; level++) {
    for (const [checkpoint, expected] of original[(level - 1) % 5].entries()) {
      assert.equal(
        capture(level, checkpoint, graphics),
        expected,
        `${graphics} ${level}/${checkpoint}`,
      );
    }
  }
}
console.log('All 52 original street hit-cue and end-gate traces matched.');
