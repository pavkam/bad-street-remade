import { submitOriginalKey } from './components/keyboard.mjs';
import { actorComparisonByte } from './actor-native-state.mjs';
import { originalRandomStream } from './original-random.mjs';
import { loadRuntimeArtwork } from './artwork.mjs';
import { legacyState } from './legacy-state.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSceneReference } from './scene-reference.mjs';
import { BadstrGame } from '../dist/game/controller.js';

// The removed tile cache borrowed score-digit scratch for layout pointers and
// stored its current entity slot. Actual score values and every video pixel remain compared.
const RETIRED_SCRATCH = new Set([
  0x76fc, 0x76fd, 0x76f0, 0x76f1, 0x76f2, 0x76f3, 0x76f4, 0x76f5, 0x76f6, 0x76f7, 0x7561, 0x76f8,
  0x76f9, 0x76fa, 0x76fb, 0x7559, 0x755a, 0x7568, 0x7573, 0x7574, 0x758e, 0x7594,
]);

const assets = new Map(
  ['badstr.exe', 'brchr.bin', 'brnib.dat', 'mindscap.pic', 'newmat.dat', 'title.pic'].map(
    (name) => [name, new Uint8Array(readFileSync(`game/${name}`))],
  ),
);

function referenceAt(point, graphics) {
  const { game, bios, readVideo } = createSceneReference(assets, graphics);
  const stop = Symbol();

  game.beforePoint = (g) => {
    if (g.moduleOffset() === point) {
      throw stop;
    }
  };

  try {
    for (let slice = 0; slice < 100; slice++) {
      game.run(100000);
    }
  } catch (error) {
    if (error !== stop) {
      throw error;
    }
  }

  assert.equal(game.moduleOffset(), point);

  return { game, bios, readVideo };
}

function differences(actual, expected, start, length) {
  const result = [];

  for (let byte = start; byte < start + length; byte++) {
    const gameData = actual.length === 65536 && expected.length === 65536;
    const left = gameData ? actorComparisonByte(actual[byte], byte) : actual[byte];
    const right = gameData ? actorComparisonByte(expected[byte], byte) : expected[byte];

    if (left !== right) {
      result.push([byte.toString(16), actual[byte], expected[byte]]);
    }
  }

  return result;
}

for (const graphics of ['cga', 'ega']) {
  test(`${graphics}: ordinary game startup reaches the original menu with matching game fields and packed video`, async () => {
    const { game: reference, readVideo } = referenceAt(0x0e84, graphics);
    let ticks = 0;
    let queries = 0;
    const clock = {
      readTick() {
        ticks = Math.floor(++queries / 8);

        return ticks;
      },
      async waitForNextTick(previous) {
        while (this.readTick() === previous) {
          /* Deterministic test clock advances when read. */
        }

        return ticks;
      },
    };
    const stop = Symbol('menu');
    const game = new BadstrGame(loadRuntimeArtwork(), {
      graphics,
      randomInteger: originalRandomStream(),
      clock,
      speaker: {
        playTone() {},
        playNoise() {},
        silence() {},
      },
      present() {
        /* Deterministic test clock advances when read. */
      },
      async yieldInput() {
        /* Deterministic test clock advances when read. */
      },
      async waitMilliseconds() {
        /* Deterministic test clock advances when read. */
      },
      showMessage(message) {
        throw Error(message);
      },
      onBoundary(name) {
        if (name === 'menu.ready') {
          throw stop;
        }
      },
    });

    game.serviceSoundTimer = () => {};

    await assert.rejects(game.run(), (error) => error === stop);
    const expected = reference.memory.bytes.subarray(0x10000, 0x20000);
    const actual = game.components.resources.original.bytes;
    const fields = [
      ...differences(actual, expected, 0x7556, 0x7540 + 0x349 - 0x7556),
      ...differences(actual, expected, 0x7860, 40),
    ].filter(([address]) => !RETIRED_SCRATCH.has(parseInt(address, 16)));

    assert.deepEqual(fields, [], 'menu game data differences');
    assert.deepEqual(
      differences(game.buffers.video, readVideo(), 0, readVideo().length).slice(0, 20),
      [],
      'menu video differences',
    );
  });

  test(`${graphics}: ordinary controller reaches the first stage along the original call chain`, async () => {
    const { game: reference, bios, readVideo } = referenceAt(0x0e84, graphics);

    bios.keys.push(0x0534);
    const stop = Symbol('stage');

    reference.beforePoint = (g) => {
      if (g.moduleOffset() === 0x61e) {
        throw stop;
      }
    };

    try {
      for (let slice = 0; slice < 100; slice++) {
        reference.run(100000);
      }
    } catch (error) {
      if (error !== stop) {
        throw error;
      }
    }

    assert.equal(reference.moduleOffset(), 0x61e);
    let ticks = 0;
    let queries = 0;
    let frames = 0;
    const clock = {
      readTick() {
        ticks = Math.floor(++queries / 8);

        return ticks;
      },
      async waitForNextTick(previous) {
        while (this.readTick() === previous) {
          /* Deterministic test clock advances when read. */
        }

        return ticks;
      },
    };
    const game = new BadstrGame(loadRuntimeArtwork(), {
      graphics,
      randomInteger: originalRandomStream(),
      clock,
      speaker: {
        playTone() {},
        playNoise() {},
        silence() {},
      },
      present() {
        /* Deterministic test clock advances when read. */
      },
      async yieldInput() {
        /* Deterministic test clock advances when read. */
      },
      async waitMilliseconds() {
        /* Deterministic test clock advances when read. */
      },
      showMessage(message) {
        throw Error(message);
      },
      onBoundary(name, game) {
        if (name === 'menu.ready') {
          game.keyboard.press('Digit4', '4');
        }

        if (name === 'frame.before' && ++frames > 3000) {
          throw Error('stage setup did not finish');
        }

        if (name === 'stage.enter') {
          throw stop;
        }
      },
    });

    game.serviceSoundTimer = () => {};

    await assert.rejects(game.run(), (error) => error === stop);
    const expected = reference.memory.bytes.subarray(0x10000, 0x20000);
    const actual = game.components.resources.original.bytes;
    const fields = differences(actual, expected, 0x7556, 0x788a - 0x7556).filter(
      ([address]) => !RETIRED_SCRATCH.has(parseInt(address, 16)),
    );

    assert.deepEqual(fields.slice(0, 40), [], 'first-stage game data differences');
    assert.deepEqual(
      differences(game.buffers.video, readVideo(), 0, readVideo().length).slice(0, 20),
      [],
      'first-stage video differences',
    );
  });

  test(`${graphics}: ordinary gameplay state and video match successive original frames across ten variants`, async () => {
    for (let variant = 0; variant < 10; variant++) {
      const { game: reference, bios, readVideo } = referenceAt(0x0e84, graphics);

      reference.memory.write8(0x1000, 0x7589, variant);
      reference.memory.write8(0x1000, 0x1029, 48 + variant);
      bios.keys.push(0x0534);
      const stop = Symbol('frame');
      let enteredRender = false;

      reference.beforePoint = (g) => {
        if (g.moduleOffset() === 0x7ae7) {
          enteredRender = true;
        }

        if (g.moduleOffset() === 0x0658 && enteredRender) {
          throw stop;
        }
      };

      const runReference = () => {
        try {
          for (let slice = 0; slice < 100; slice++) {
            reference.run(100000);
          }
        } catch (error) {
          if (error !== stop) {
            throw error;
          }
        }

        assert.equal(reference.moduleOffset(), 0x0658);
      };

      runReference();
      let ticks = 0;
      let queries = 0;
      let frame = 0;
      let stage = false;
      const clock = {
        readTick() {
          ticks = Math.floor(++queries / 8);

          return ticks;
        },
        async waitForNextTick(previous) {
          while (this.readTick() === previous) {
            /* Deterministic test clock advances when read. */
          }

          return ticks;
        },
      };
      const inputs = new Map([
        [5, [[0x4d, 0]]],
        [25, [[0x1c, 13]]],
        [
          40,
          [
            [0x9c, 0],
            [0xcd, 0],
          ],
        ],
      ]);
      let completed = false;
      const game = new BadstrGame(loadRuntimeArtwork(), {
        graphics,
        randomInteger: originalRandomStream(),
        clock,
        speaker: {
          playTone() {},
          playNoise() {},
          silence() {},
        },
        present() {
          /* Deterministic test clock advances when read. */
        },
        async yieldInput() {
          /* Deterministic test clock advances when read. */
        },
        async waitMilliseconds() {
          /* Deterministic test clock advances when read. */
        },
        showMessage(message) {
          throw Error(message);
        },
        onBoundary(name, game) {
          if (name === 'menu.ready') {
            legacyState(game).stageVariant.value = variant;
            game.components.resources.original.writeByte(0x1029, 48 + variant);
            game.keyboard.press('Digit4', '4');
          }

          if (name === 'stage.enter') {
            stage = true;
          }

          if (!stage) {
            return;
          }

          if (name === 'stage.frame.after') {
            if (frame > 0) {
              runReference();
            }

            const expected = reference.memory.bytes.subarray(0x10000, 0x20000);
            const actual = game.components.resources.original.bytes;
            const fields = differences(actual, expected, 0x7556, 0x788a - 0x7556).filter(
              ([address]) => !RETIRED_SCRATCH.has(parseInt(address, 16)),
            );

            assert.deepEqual(fields.slice(0, 15), [], `variant ${variant} frame ${frame} data`);
            assert.deepEqual(
              differences(game.buffers.video, readVideo(), 0, readVideo().length).slice(0, 15),
              [],
              `variant ${variant} frame ${frame} video`,
            );
            frame++;

            if (frame === 60) {
              completed = true;

              throw stop;
            }

            for (const [scan, ascii] of inputs.get(frame) ?? []) {
              bios.hardwareKeys.push({ scan, ascii });
              submitOriginalKey(game.keyboard, scan, ascii);
            }

            enteredRender = false;
          }
        },
      });

      game.serviceSoundTimer = () => {};

      await assert.rejects(game.run(), (error) => error === stop);
      assert.ok(completed);
    }
  });
}
