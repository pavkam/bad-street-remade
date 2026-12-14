// Original-game recordings for candidate-side tapes that the frozen tag does not contain.
//
// The tag's capture-original.mjs only iterates the tag's own scenarios, so this module repeats its
// recording procedure for tapes that live in the candidate (tests/replays/opening-clears.mjs): the
// same instruction addresses, key delivery, entry writes and interval digests, run on the unmodified
// original through the tag's scene reference. It never edits the tagged checkout.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const originalFiles = [
  'badstr.exe',
  'brchr.bin',
  'brnib.dat',
  'mindscap.pic',
  'newmat.dat',
  'title.pic',
];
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
const framesPerInterval = 32;
const keys = {
  Enter: [0x1c, 13],
  ArrowRight: [0x4d, 0],
  ArrowUp: [0x48, 0],
  ArrowDown: [0x50, 0],
  ArrowLeft: [0x4b, 0],
};

export function loadOriginalAssets(root) {
  return new Map(
    originalFiles.map((name) => [name, new Uint8Array(readFileSync(join(root, 'game', name)))]),
  );
}

function setInitialEntry(game, entry) {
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

// The state projection of the tagged recorder (sessionAndActors in capture-original.mjs).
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

/**
 * Records one tape on the original. `createSceneReference` is the tag's factory, possibly wrapped by
 * the reader's observation tap. Returns the accepted random requests and the legacy interval
 * digests (state JSON and raw video bytes) in the tag's expected.json format.
 */
export function captureOriginalTape(createSceneReference, assets, tape, graphics) {
  const { game, bios, readVideo } = createSceneReference(assets, graphics);
  const random = [];
  const intervals = [];
  let menuIndex = 0;
  let initialized = false;
  let rendered = false;
  let frame = 0;
  let pixels = createHash('sha256');
  let state = createHash('sha256');
  const complete = Symbol('last frame');

  game.beforePoint = () => {
    switch (game.moduleOffset()) {
      case points.menuReady: {
        const code = tape.menuKeys[menuIndex++];

        assert.ok(code, `${tape.id}/${graphics}: unexpected menu request`);
        bios.keys.push(code === 'Digit1' ? 0x0231 : 0x0534);
        break;
      }
      case points.stageSetup:
        if (!initialized) {
          initialized = true;
          setInitialEntry(game, tape.firstEntry);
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
        state.update(JSON.stringify(sessionAndActors(game))).update('\n');
        pixels.update(readVideo());

        if (frame % framesPerInterval === 0 || frame === tape.frames) {
          intervals.push({ frame, state: state.digest('base64'), pixels: pixels.digest('base64') });
          state = createHash('sha256');
          pixels = createHash('sha256');
        }

        if (frame === tape.frames) {
          throw complete;
        }

        for (const [afterFrame, code, pressed] of tape.inputs) {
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
    // The cap is one hundred times larger than the tag's: a complete level needs far more
    // instructions than the shorter tapes (the tag allows 10,000 slices of 100,000).
    for (let slice = 0; slice < 1000000; slice++) {
      game.run(100000);
    }
  } catch (error) {
    if (error !== complete) {
      throw error;
    }

    return { random, intervals };
  }

  assert.fail(`${tape.id}/${graphics} stopped at ${frame}/${tape.frames} gameplay frames`);
}
