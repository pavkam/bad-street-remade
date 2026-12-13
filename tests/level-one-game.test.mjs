import { submitOriginalKey } from './components/keyboard.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { BadstrGame } from '../dist/game/controller.js';
import { installReferenceStage } from './stage-reference.mjs';
import { loadRuntimeArtwork } from './artwork.mjs';
import { originalImage } from './native-fixture.mjs';
import { originalRandomStream } from './original-random.mjs';

const STOP = Symbol('comparison complete');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** Compare the whole engine with only its encounter scheduler replaced. Audio is not stubbed out. */
async function recordGame(graphics, scenario, reference) {
  let ticks = 0;
  let queries = 0;
  let frames = 0;
  let entries = 0;
  const random = originalRandomStream();
  const randomCalls = [];
  const sounds = [];
  const rendered = [];
  const boundaries = [];
  const observed = [];
  const clock = {
    readTick() {
      ticks = Math.floor(++queries / 8);

      return ticks;
    },
    async waitForNextTick(previous) {
      while (this.readTick() === previous) {
        // The deterministic clock advances on reads, just as the original comparison fixtures do.
      }

      return ticks;
    },
  };
  const game = new BadstrGame(loadRuntimeArtwork(), {
    graphics,
    randomInteger(limit) {
      const value = random(limit);

      randomCalls.push({ limit, value });

      return value;
    },
    clock,
    speaker: {
      playTone(frequency) {
        sounds.push({ tick: ticks, kind: 'tone', frequency });
      },
      playNoise(milliseconds) {
        sounds.push({ tick: ticks, kind: 'noise', milliseconds });
      },
      silence() {
        sounds.push({ tick: ticks, kind: 'silence' });
      },
    },
    present(video, mode) {
      rendered.push({ tick: ticks, mode, pixels: hash(video) });
    },
    async yieldInput() {},
    async waitMilliseconds() {},
    showMessage(message) {
      assert.fail(message);
    },
    onBoundary(name, current) {
      boundaries.push({ tick: ticks, name });

      if (name === 'menu.ready') {
        current.components.session.playerCount = scenario === 'alternating' ? 2 : 1;
        current.keyboard.press('Digit4', '4');
      }

      if (name === 'stage.setup' && scenario === 'checkpoint-restart' && entries === 0) {
        current.components.session.active.difficulty = 1;
      }

      if (name === 'stage.enter') {
        entries++;
        observed.push({
          variant: current.components.session.active.variant,
          difficulty: current.components.session.active.difficulty,
          nativeLevel: current.components.stage.level?.definition.id ?? null,
        });
      }

      if (name !== 'stage.frame.after') {
        return;
      }

      // Program-position correspondence is supplied by the offline codec; no state is excluded.
      boundaries.push({
        tick: ticks,
        name: 'state',
        image: hash(originalImage(current.components).bytes),
      });
      frames++;

      if (frames === 240) {
        throw STOP;
      }

      const keys = new Map([
        [5, [[0x4d, 0]]],
        [25, [[0x1c, 13]]],
        [
          40,
          [
            [0x9c, 0],
            [0xcd, 0],
          ],
        ],
        [
          110,
          [
            [0x48, 0],
            [0x1c, 13],
          ],
        ],
        [
          135,
          [
            [0xc8, 0],
            [0x9c, 0],
          ],
        ],
      ]);

      for (const [scan, ascii] of keys.get(frames) ?? []) {
        submitOriginalKey(current.keyboard, scan, ascii);
      }

      if (frames === 50 || (scenario === 'alternating' && frames === 150)) {
        if (scenario === 'transition') {
          current.components.session.active.completionCountdown = 0;
        } else {
          current.components.entities.items[current.components.entities.playerEntitySlot].health =
            0;
        }
      }
    },
  });

  if (reference) {
    installReferenceStage(game.components);
  }

  await assert.rejects(game.run(), (error) => error === STOP);
  assert.equal(frames, 240);
  assert.ok(entries >= 2, 'A death/restart or stage transition actually occurs');
  assert.ok(
    sounds.some((sound) => sound.kind === 'tone'),
    'Real sequencer/mixer output is recorded',
  );

  return { sounds, rendered, boundaries, randomCalls, observed };
}

for (const graphics of ['cga', 'ega']) {
  for (const scenario of ['alternating', 'checkpoint-restart', 'transition']) {
    test(`${graphics}: Level One ${scenario} preserves full frames, game state, random calls and timed sound requests`, async () => {
      const before = await recordGame(graphics, scenario, true);
      const after = await recordGame(graphics, scenario, false);

      assert.ok(
        after.observed.some((entry) => entry.nativeLevel === 1),
        'The live game uses LevelOne',
      );
      assert.ok(before.observed.every((entry) => entry.nativeLevel === null));
      assert.deepEqual(
        after.observed.map(({ variant, difficulty }) => ({ variant, difficulty })),
        before.observed.map(({ variant, difficulty }) => ({ variant, difficulty })),
      );
      assert.deepEqual(after.rendered, before.rendered, 'Every presented frame and its tick');
      assert.deepEqual(
        after.boundaries,
        before.boundaries,
        'All lifecycle boundaries and full state images',
      );
      assert.deepEqual(
        after.sounds,
        before.sounds,
        'Actual speaker requests, including their ticks',
      );
      assert.deepEqual(after.randomCalls, before.randomCalls, 'Random call order and consumption');

      if (scenario === 'transition') {
        assert.ok(
          after.observed.some((entry) => entry.variant === 2 && entry.nativeLevel === 2),
          'Level Two is constructed after Level One is released',
        );
      }
    });
  }
}
