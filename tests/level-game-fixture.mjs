import { submitOriginalKey } from './components/keyboard.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BadstrGame } from '../dist/game/controller.js';
import { installReferenceStage } from './stage-reference.mjs';
import { loadRuntimeArtwork } from './artwork.mjs';
import { originalImage } from './native-fixture.mjs';
import { originalRandomStream } from './original-random.mjs';
import { installReferenceLevelConfiguration } from './level-configuration-reference.mjs';

const STOP = Symbol('comparison complete');
const MAX_PRESENTED_FRAMES = 4096;
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** Compare the whole engine with only its encounter scheduler replaced. Audio is not stubbed out. */
export async function recordLevelGame(
  variant,
  checkpoint,
  graphics,
  scenario,
  reference,
  hooks = {},
) {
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
      assert.ok(
        rendered.length <= MAX_PRESENTED_FRAMES,
        'Level comparison did not finish within its presentation budget',
      );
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

      if (
        name === 'stage.setup' &&
        (entries === 0 || (scenario === 'alternating' && entries === 1))
      ) {
        // Select an actual stage entry rather than triggering advanceStageState() again.
        current.components.session.active.completionCountdown = 250;
        current.components.session.active.variant = variant;
        const displayed = variant === 9 ? 8 : variant === 8 ? 9 : variant;

        current.components.session.active.stageTens = 48 + Math.floor(displayed / 10);
        current.components.session.active.stageOnes = 48 + (displayed % 10);
        current.components.session.active.difficulty = checkpoint;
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
        image: hash(
          hooks.stateImage
            ? hooks.stateImage(current.components)
            : originalImage(current.components).bytes,
        ),
      });
      frames++;
      hooks.frame?.(current, frames);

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

  hooks.setup?.(game);

  if (reference) {
    installReferenceLevelConfiguration(game);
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
