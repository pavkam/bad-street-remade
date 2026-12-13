import { submitOriginalKey } from './components/keyboard.mjs';
import { bonusCases, packedScore, timeDigits } from './time-bonus-cases.mjs';
import { actorComparisonByte } from './actor-native-state.mjs';
import { originalRandomStream } from './original-random.mjs';
import { loadRuntimeArtwork } from './artwork.mjs';
import { legacyState } from './legacy-state.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assertReferenceFrame, createSceneReference } from './scene-reference.mjs';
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
const stop = Symbol('boundary');

function makeReference(players, graphics) {
  const { game, bios, readVideo } = createSceneReference(assets, graphics);

  game.beforePoint = (g) => {
    if (g.moduleOffset() === 0xe84) {
      throw stop;
    }
  };

  try {
    for (let i = 0; i < 100; i++) {
      game.run(100000);
    }
  } catch (e) {
    if (e !== stop) {
      throw e;
    }
  }

  assert.equal(game.moduleOffset(), 0xe84);
  legacyState(game).playerCountOrDemo.value = players;
  bios.keys.push(0x0534);

  return { game, bios, readVideo };
}

function diff(actual, expected, start, end) {
  const result = [];

  for (let i = start; i < end; i++) {
    const left = actorComparisonByte(actual[i], i);
    const right = actorComparisonByte(expected[i], i);

    if (left !== right && !RETIRED_SCRATCH.has(i)) {
      result.push([i.toString(16), actual[i], expected[i]]);
    }
  }

  return result.slice(0, 15);
}

for (const graphics of ['cga', 'ega']) {
  const scenarios = [
    { scenario: 'two-player' },
    { scenario: 'transition' },
    ...bonusCases.map((bonus) => ({
      scenario: `time bonus P${bonus.player}, ${bonus.lives} lives, ${bonus.score} points, ${bonus.seconds}s`,
      bonus,
    })),
  ];

  for (const { scenario, bonus } of scenarios) {
    test(`${graphics}: ${scenario} preserves state and video across stage restart`, async () => {
      const players = scenario === 'two-player' || bonus?.player === 2 ? 2 : 1;
      const { game: reference, readVideo } = makeReference(players, graphics);
      let entered = false;

      reference.beforePoint = (g) => {
        if (g.moduleOffset() === 0x7ae7) {
          entered = true;
        }

        if (g.moduleOffset() === 0x658 && entered) {
          throw stop;
        }
      };

      const advance = () => {
        try {
          for (let i = 0; i < 100; i++) {
            reference.run(100000);
          }
        } catch (e) {
          if (e !== stop) {
            throw e;
          }
        }

        assert.equal(reference.moduleOffset(), 0x658);
      };

      advance();
      let ticks = 0;
      let queries = 0;
      let frame = 0;
      let complete = false;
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
            legacyState(game).playerCountOrDemo.value = players;
            game.keyboard.press('Digit4', '4');
          }

          if (name !== 'stage.frame.after') {
            return;
          }

          if (frame > 0) {
            advance();
          }

          const expected = reference.memory.bytes.subarray(0x10000, 0x20000);

          assert.deepEqual(
            diff(game.components.resources.original.bytes, expected, 0x7556, 0x788a),
            [],
            `${scenario} frame ${frame} data`,
          );
          assertReferenceFrame(game.buffers.video, readVideo(), `${scenario} frame ${frame} video`);
          frame++;

          if (bonus && game.components.session.active.variant === 2) {
            assert.equal(game.components.session.active.lives, bonus.finalLives);
            assert.deepEqual(game.components.session.active.score, packedScore(bonus.finalScore));
            complete = true;

            throw stop;
          }

          if (frame === 220) {
            assert.ok(!bonus, 'Time bonus did not advance the level');
            complete = true;

            throw stop;
          }

          if (frame === 5 || (scenario === 'two-player' && frame === 120)) {
            if (scenario !== 'two-player') {
              legacyState(game).stageCompletionCountdown.value = 0;
              reference.state.stageCompletionCountdown.value = 0;

              if (bonus) {
                const digits = timeDigits(bonus.seconds);
                const score = packedScore(bonus.score);

                for (const state of [legacyState(game), reference.state]) {
                  state.stageProgress.value = 1;
                  state.activePlayerOrdinal.value = bonus.player;
                  state.activeLives.value = bonus.lives;

                  for (let index = 0; index < 3; index++) {
                    state.scoreBytes.set(index, score[index]);
                    state.stageTimeDigits.set(index, digits[index]);
                  }
                }
              }
            } else {
              legacyState(game).entityHealth.set(legacyState(game).playerEntitySlot.value, 0);
              reference.state.entityHealth.set(reference.state.playerEntitySlot.value, 0);
            }
          }

          entered = false;
        },
      });

      game.serviceSoundTimer = () => {};

      await assert.rejects(game.run(), (error) => error === stop);
      assert.ok(complete);
    });
  }

  test(`${graphics}: final life and high-score name entry return to the original menu with the edited name`, async () => {
    for (const insert of [false, true]) {
      const { game: reference, bios, readVideo } = makeReference(1, graphics);
      let rendered = false;
      let referenceNames = 0;
      const names = [
        [0x1e, 65],
        [0x30, 66],
        [0x2e, 67],
        [0x0e, 8],
        [0x20, 68],
        [0x1c, 13],
      ];

      reference.beforePoint = (g) => {
        if (g.moduleOffset() === 0x7ae7) {
          rendered = true;
        }

        if (g.moduleOffset() === 0x265a && referenceNames < names.length) {
          const [scan, ascii] = names[referenceNames++];

          bios.keys.push((scan << 8) | ascii);
        }

        if (g.moduleOffset() === 0xdcf || (g.moduleOffset() === 0x658 && rendered)) {
          throw stop;
        }
      };

      const advance = () => {
        try {
          for (let i = 0; i < 100; i++) {
            reference.run(100000);
          }
        } catch (e) {
          if (e !== stop) {
            throw e;
          }
        }
      };

      advance();
      assert.equal(reference.moduleOffset(), 0x658);
      let ticks = 0;
      let queries = 0;
      let frame = 0;
      let stage = false;
      let complete = false;
      let nameIndex = 0;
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

          if (name === 'stage.enter') {
            stage = true;
          }

          if (name === 'high-score.key' && nameIndex < names.length) {
            const [scan, ascii] = names[nameIndex++];

            submitOriginalKey(game.keyboard, scan, ascii);
            submitOriginalKey(game.keyboard, scan | 128, 0);
          }

          if (name === 'stage.frame.after') {
            if (frame > 0) {
              advance();
            }

            assert.equal(reference.moduleOffset(), 0x658);
            assert.deepEqual(
              diff(
                game.components.resources.original.bytes,
                reference.memory.bytes.subarray(0x10000, 0x20000),
                0x7556,
                0x788a,
              ),
              [],
              `last life ${insert} frame ${frame}`,
            );
            frame++;

            if (frame === 5) {
              legacyState(game).activeLives.value = 1;
              reference.state.activeLives.value = 1;
              legacyState(game).entityHealth.set(legacyState(game).playerEntitySlot.value, 0);
              reference.state.entityHealth.set(reference.state.playerEntitySlot.value, 0);

              if (insert) {
                for (let byte = 0; byte < 3; byte++) {
                  legacyState(game).scoreBytes.set(byte, 0x99);
                  reference.state.scoreBytes.set(byte, 0x99);
                }
              }
            }

            rendered = false;
          }

          if (name === 'menu.enter' && stage) {
            advance();
            assert.equal(reference.moduleOffset(), 0xdcf);
            assert.deepEqual(
              diff(
                game.components.resources.original.bytes,
                reference.memory.bytes.subarray(0x10000, 0x20000),
                0x7556,
                0x788a,
              ),
              [],
              `last life ${insert} returned game data`,
            );
            assert.deepEqual(
              game.components.session.active.score,
              Array.from(reference.memory.bytes.subarray(0x17859, 0x1785c)),
              'the score saved by the original survives high-score table drawing and name entry',
            );
            assert.deepEqual(
              diff(
                game.components.resources.original.bytes,
                reference.memory.bytes.subarray(0x10000, 0x20000),
                0x2328,
                0x2364,
              ),
              [],
              `last life ${insert} score table`,
            );
            assertReferenceFrame(
              game.buffers.video,
              readVideo(),
              `last life ${insert} returned video`,
            );

            if (insert) {
              assert.equal(nameIndex, 6);
              assert.deepEqual(
                Array.from(game.components.resources.original.bytes.subarray(0x232b, 0x232e)),
                [18, 19, 21],
              );
            }

            complete = true;

            throw stop;
          }
        },
      });

      game.serviceSoundTimer = () => {};

      await assert.rejects(game.run(), (e) => e === stop);
      assert.ok(complete);
    }
  });

  test(`${graphics}: attract demo expiry, player death and key exit follow the original return to menu`, async () => {
    for (const scenario of ['expiry', 'death', 'key']) {
      const { game: reference, bios, readVideo } = makeReference(0, graphics);
      let rendered = false;
      let started = false;

      reference.beforePoint = (g) => {
        if (g.moduleOffset() === 0x7ae7) {
          rendered = true;
        }

        if ((g.moduleOffset() === 0xdcf && started) || (g.moduleOffset() === 0x658 && rendered)) {
          throw stop;
        }
      };

      const advance = () => {
        try {
          for (let i = 0; i < 100; i++) {
            reference.run(100000);
          }
        } catch (e) {
          if (e !== stop) {
            throw e;
          }
        }
      };

      advance();
      assert.equal(reference.moduleOffset(), 0x658);
      started = true;
      let queries = 0;
      let frame = 0;
      let complete = false;
      const clock = {
        readTick() {
          return Math.floor(++queries / 8);
        },
        async waitForNextTick(previous) {
          let tick;

          do {
            tick = this.readTick();
          } while ((tick & 255) === previous);

          return tick;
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
            legacyState(game).savedPlayerCountBeforeDemo.value = 0;
            legacyState(game).playerCountOrDemo.value = 0;
            game.keyboard.press('Digit4', '4');
          }

          if (name === 'stage.frame.after') {
            if (frame > 0) {
              advance();
            }

            assert.equal(reference.moduleOffset(), 0x658);
            assert.deepEqual(
              diff(
                game.components.resources.original.bytes,
                reference.memory.bytes.subarray(0x10000, 0x20000),
                0x7556,
                0x788a,
              ),
              [],
              `${scenario} demo frame ${frame}`,
            );

            if (++frame === 5) {
              if (scenario === 'expiry') {
                game.components.resources.original.writeByte(0x7622, 1);
                reference.memory.write8(0x1000, 0x7622, 1);
              }

              if (scenario === 'death') {
                legacyState(game).entityHealth.set(legacyState(game).playerEntitySlot.value, 0);
                reference.state.entityHealth.set(reference.state.playerEntitySlot.value, 0);
              }

              if (scenario === 'key') {
                game.keyboard.press('KeyA', 'A');
                bios.keys.push(0x1e41);
              }
            }

            rendered = false;
          }

          if (name === 'menu.enter' && frame) {
            advance();
            assert.equal(reference.moduleOffset(), 0xdcf);
            assert.deepEqual(
              diff(
                game.components.resources.original.bytes,
                reference.memory.bytes.subarray(0x10000, 0x20000),
                0x7556,
                0x788a,
              ),
              [],
              `${scenario} demo returned data`,
            );
            assertReferenceFrame(
              game.buffers.video,
              readVideo(),
              `${scenario} demo returned video`,
            );
            complete = true;

            throw stop;
          }
        },
      });

      game.serviceSoundTimer = () => {};

      await assert.rejects(game.run(), (e) => e === stop);
      assert.ok(complete);
    }
  });
}
