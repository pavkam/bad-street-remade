// From the evidence checkout, run npm ci and npm run build:reference, then:
//   node tests/replays/capture-original.mjs                     # verify all accepted observations
//   node tests/replays/capture-original.mjs --capture victory  # emit a scenario's original observations
//   node tests/replays/capture-original.mjs --verify karate-followup
// A new scenario in scenarios.mjs can be captured before it has an expected.json entry.
// Timed browser presentations and speaker requests are separate baseline observations.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { entryState, scenarios } from './scenarios.mjs';
import { createSceneReference } from '../scene-reference.mjs';

const ORIGINAL_SHA256 = '8ac5b2f6a82de59ea939eda9a86454f060236d2d2c74d13bd8439d830577611b';
const originalFiles = [
  'badstr.exe',
  'brchr.bin',
  'brnib.dat',
  'mindscap.pic',
  'newmat.dat',
  'title.pic',
];
const assets = new Map(
  originalFiles.map((name) => [
    name,
    new Uint8Array(readFileSync(new URL(`../../game/${name}`, import.meta.url))),
  ]),
);
const points = {
  menuReady: 0xe84,
  stageSetup: 0x5b9,
  randomAccepted: 0x82,
  render: 0x7ae7,
  afterStageFrame: 0x658,
};
const dataSegment = 0x1000;
const checkpointAddress = 0x7620;
const stageDigitsAddress = 0x1028;
const keys = {
  Enter: [0x1c, 13],
  ArrowRight: [0x4d, 0],
  ArrowUp: [0x48, 0],
  ArrowDown: [0x50, 0],
  ArrowLeft: [0x4b, 0],
};
const framesPerInterval = 32;
// Terminal opcode of each original stage program used by a scripted transition.
const finalSpawnInstructions = { 6: 0x1583, 8: 0x160e, 9: 0x1678 };
const spawnContinuationAddress = 0x7593;
const spawnScheduleFinishedAddress = 0x7597;
const scrollGateAddress = 0x7588;

assert.equal(createHash('sha256').update(assets.get('badstr.exe')).digest('hex'), ORIGINAL_SHA256);

function setInitialEntry(game, scenario) {
  const entry = entryState(scenario);
  const state = game.state;

  if (entry.variant !== undefined) {
    state.stageVariant.value = entry.variant;
  }

  if (entry.progress !== undefined) {
    state.stageProgress.value = entry.progress;
  }

  if (entry.completionCountdown !== undefined) {
    state.stageCompletionCountdown.value = entry.completionCountdown;
  }

  if (entry.difficulty !== undefined) {
    game.memory.write8(dataSegment, checkpointAddress, entry.difficulty);
  }

  if (entry.stageTens !== undefined) {
    game.memory.write8(dataSegment, stageDigitsAddress, entry.stageTens);
  }

  if (entry.stageOnes !== undefined) {
    game.memory.write8(dataSegment, stageDigitsAddress + 1, entry.stageOnes);
  }
}

// Match the public state projection in controller.mjs from the original data segment.
// Ignore bytes in free actor slots. Position uses the two original x tables.
function sessionAndActors(game) {
  const s = game.state;
  const actors = Array.from({ length: 5 }, (_, slot) => {
    const role = s.entityRole.get(slot);

    if (role === 255) {
      return null;
    }

    return [
      role,
      s.entityHealth.get(slot),
      s.entityXLow.get(slot) | (s.entityXHigh.get(slot) << 8),
      s.entityY.get(slot),
      s.entityFacing.get(slot),
      s.entityAnimationFrame.get(slot),
      s.entityRenderedFrame.get(slot),
    ];
  });

  return [
    s.stageVariant.value,
    game.memory.read8(dataSegment, checkpointAddress),
    s.activeLives.value,
    s.stageCompletionCountdown.value,
    s.activePlayerOrdinal.value,
    ...[0, 1, 2].map((i) => s.scoreBytes.get(i)),
    ...[0, 1, 2].map((i) => s.stageTimeDigits.get(i)),
    s.worldColumn.value,
    ...actors,
  ];
}

function capture(scenario, graphics) {
  const { game, bios, readVideo } = createSceneReference(assets, graphics);
  const random = [];
  const intervals = [];
  let menuSteps = scenario.checkpoint === 0 && scenario.level <= 3 ? scenario.level - 1 : 0;
  let initialized = false;
  let rendered = false;
  let frame = 0;
  let pixels = createHash('sha256');
  let state = createHash('sha256');
  const complete = Symbol('last frame');

  game.beforePoint = () => {
    const address = game.moduleOffset();

    switch (address) {
      case points.menuReady:
        if (menuSteps > 0) {
          menuSteps--;
          bios.keys.push(0x0231);
        } else {
          bios.keys.push(0x0534);
        }

        break;
      case points.stageSetup:
        if (!initialized) {
          initialized = true;
          setInitialEntry(game, scenario);
        }

        break;
      case points.randomAccepted:
        // AL holds the accepted sample. The bound is about to be overwritten by that sample.
        random.push([frame, game.state.randomBoundOrResult.value, game.registers.al]);
        break;
      case points.render:
        rendered = true;
        break;
      case points.afterStageFrame: {
        // Returning from a keyboard interrupt can revisit the same instruction.
        if (!rendered) {
          break;
        }

        rendered = false;
        frame++;
        const fields = sessionAndActors(game);

        if (scenario.ending) {
          const { successor, arrival, display } = scenario.ending;
          const remaining = arrival - frame - 1;
          const where = `${scenario.id}/${graphics}, original frame ${frame}`;

          assert.equal(
            game.state.stageVariant.value,
            frame < arrival ? scenario.level : successor,
            where,
          );

          if (remaining >= 0 && remaining <= 25) {
            assert.equal(game.state.stageCompletionCountdown.value, remaining, where);
            assert.equal(game.memory.read8(dataSegment, spawnScheduleFinishedAddress), 255, where);
            assert.equal(game.memory.read8(dataSegment, scrollGateAddress), 255, where);
            assert.deepEqual(
              fields
                .slice(12)
                .filter(Boolean)
                .map((actor) => actor[0]),
              [0],
              where,
            );
          }

          if (frame === arrival) {
            const digits = [
              game.memory.read8(dataSegment, stageDigitsAddress),
              game.memory.read8(dataSegment, stageDigitsAddress + 1),
            ];

            assert.deepEqual(digits, [48 + Math.floor(display / 10), 48 + (display % 10)], where);
            assert.equal(game.memory.read8(dataSegment, checkpointAddress), 0, where);
          }
        }

        state.update(JSON.stringify(fields)).update('\n');
        pixels.update(readVideo());

        if (frame % framesPerInterval === 0 || frame === scenario.frames) {
          intervals.push({ frame, state: state.digest('base64'), pixels: pixels.digest('base64') });
          state = createHash('sha256');
          pixels = createHash('sha256');
        }

        if (frame === scenario.frames) {
          throw complete;
        }

        if (frame === scenario.finishSpawnSchedule?.afterFrame) {
          assert.equal(
            game.state.worldColumn.value,
            scenario.finishSpawnSchedule.worldColumn,
            'original column before the scripted transition',
          );
          assert.deepEqual(
            fields
              .slice(12)
              .filter((actor) => actor && actor[0] !== 0)
              .map(([role, health]) => [role, health]),
            scenario.finishSpawnSchedule.actors,
            'original occupants before the scripted transition',
          );
          assert.equal(game.memory.read8(dataSegment, spawnScheduleFinishedAddress), 0);
          assert.equal(game.state.stageCompletionCountdown.value, 250);
          const finish = finalSpawnInstructions[scenario.level];

          assert.equal(
            game.memory.read8(dataSegment, finish),
            255,
            'original end-of-waves instruction',
          );
          // The original interpreter resumes from a stored instruction. Mark its schedule
          // finished with both writes: the terminal opcode address and the finished flag.
          game.memory.write16(dataSegment, spawnContinuationAddress, finish);
          game.memory.write8(dataSegment, spawnScheduleFinishedAddress, 255);
        }

        for (const [afterFrame, code, pressed] of scenario.inputs) {
          if (frame === afterFrame) {
            const [scan, ascii] = keys[code];

            bios.hardwareKeys.push({
              scan: pressed ? scan : scan | 0x80,
              ascii: pressed ? ascii : 0,
            });
          }
        }

        break;
      }
    }
  };

  try {
    for (let slice = 0; slice < 10000; slice++) {
      game.run(100000);
    }
  } catch (error) {
    if (error !== complete) {
      throw error;
    }

    return { random, intervals };
  }

  assert.fail(`${scenario.id}/${graphics} stopped at ${frame}/${scenario.frames} gameplay frames`);
}

const [option, id] = process.argv.slice(2);
const emit = option === '--capture';
const karateFollowup = JSON.parse(
  readFileSync(new URL('../fixtures/karate-followup.json', import.meta.url)),
);

assert.ok(
  !option || emit || option === '--verify',
  'Usage: capture-original.mjs [--capture|--verify [scenario-id]]',
);
const selected = [...scenarios, karateFollowup].filter((s) => !id || s.id === id);

assert.ok(selected.length, `Unknown scenario ${id}`);
const fixtures = emit
  ? {}
  : {
      ...JSON.parse(readFileSync(new URL('./expected.json', import.meta.url))),
      [karateFollowup.id]: karateFollowup,
    };
const captures = {};

for (const scenario of selected) {
  for (const profile of ['cga', 'ega']) {
    const actual = capture(scenario, profile);
    const label = `${scenario.id}/${profile}`;

    if (emit) {
      captures[label] = actual;
    } else {
      const expected = fixtures[scenario.id];

      assert.deepEqual(actual.random, expected.random, `${label}: random requests/results`);
      assert.equal(actual.intervals.length, expected.intervals.length, label);

      for (const [i, sample] of actual.intervals.entries()) {
        const interval = expected.intervals[i];
        const where = `${label} at frame ${sample.frame}`;

        assert.equal(sample.frame, interval.frame, where);
        assert.equal(sample.state, interval.state, `${where}: original actor and session state`);
        assert.equal(sample.pixels, interval[profile].pixels, `${where}: original visible pixels`);
      }

      console.log(
        `${label}: matched ${scenario.frames} gameplay frames and ${actual.random.length} random requests`,
      );
    }
  }
}

if (emit) {
  console.log(JSON.stringify(captures, null, 2));
}
