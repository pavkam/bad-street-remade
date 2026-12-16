import assert from 'node:assert/strict';
import { BUNDLED_ARTWORK } from '../../dist/resources.js';
import { BadstrGame } from '../../dist/game/controller.js';
import { GameBoundary } from '../../dist/game/boundary.js';
import { gameKey } from './frame-keys.mjs';
import { replayClock } from './clock.mjs';
import { replayDisplay } from './picture-mode.mjs';

// Plays one case on the game as tools/reference/observations/frame-recording.mjs plays it on the original:
// the same menu keys, the same keys at each poll of the high-score name entry, the same seeds at the same
// stage frames, the original's random draws, and every presented picture from the case's first frame on.
// A case holds (see the original's side for the shared fields):
//   menuKeys   [[code, character]] pressed at the first menu requests; the next request ends the run
//   pollKeys   { boundary, keys }: at each GameBoundary 'boundary', the next entry of 'keys'
//              ([code, character] or null) is pressed and released
//   onFrame    (components, frame): called after each stage frame
//   summary    (components): the cells of a presented picture, an array
//   skipPresent (components, presents): true for a present that the original has no render for
//   recorder   () => a recorder
//   result     (recorder, { polls, components })
export const FIRST_SEED_FRAME = 5;

export async function replayFrames(kase, graphics, random, onPicture, pictures) {
  let drawn = 0;
  const recorder = kase.recorder();
  const complete = Symbol('menu again');
  const clock = replayClock();
  const browser = replayDisplay(pictures);
  let menuRequests = 0;
  let frame = 0;
  let polls = 0;
  let presents = 0;
  let renders = 0;
  const releases = [];
  let staged = false;

  const game = new BadstrGame(BUNDLED_ARTWORK, {
    graphics,
    randomInteger(limit) {
      const [bound, value] =
        random[drawn++] ?? assert.fail('more random draws than the original made');

      assert.equal(limit, bound, `random draw ${drawn}`);

      return value;
    },
    clock,
    speaker: { playTone() {}, playNoise() {}, silence() {} },
    async waitMilliseconds() {},
    async yieldInput() {
      assert.fail('unexpected input wait');
    },
    present(video, mode) {
      browser.present(video, mode);
      presents++;

      if (staged && frame >= (kase.observeFromFrame ?? FIRST_SEED_FRAME)) {
        const { components } = game;

        if (kase.skipPresent?.(components, presents)) {
          return;
        }

        if (browser.image) {
          onPicture?.(browser.image);
        }

        recorder.render(browser.bytes, kase.summary(components));
        renders++;

        if (renders === kase.endAtRender) {
          throw complete;
        }

        for (const { render, key, hold = 1 } of kase.schedule ?? []) {
          if (render === renders) {
            game.keyboard.press(...gameKey(key));
            releases.push({ at: renders + hold, code: gameKey(key)[0] });
          }
        }

        for (const { at, code } of releases) {
          if (at === renders) {
            game.keyboard.release(code);
          }
        }
      }
    },
    onBoundary(name, current) {
      const { components, keyboard } = current;

      // The title and the splash are presented before the menu; the original's renders start at the menu.
      if (
        name === GameBoundary.StageSetup ||
        (name === GameBoundary.MenuEnter && kase.observeBeforeStage)
      ) {
        staged = true;
      }

      if (name === GameBoundary.MenuReady && kase.menuKeys) {
        if (menuRequests < kase.menuKeys.length) {
          const key = kase.menuKeys[menuRequests++];

          if (key !== null) {
            keyboard.press(...key);
          }
        } else {
          throw complete;
        }
      }

      // As the original's recorder does: a key already waiting in the buffer is read first.
      if (kase.pollKeys && name === kase.pollKeys.boundary && keyboard.queued.length === 0) {
        const key = kase.pollKeys.keys[polls++];

        if (key) {
          keyboard.press(key[0], key[1]);
          keyboard.release(key[0]);
        }
      }

      if (name === GameBoundary.StageFrameAfter) {
        frame++;
        kase.onFrame(components, frame);
      }
    },
  });

  try {
    await game.run();
  } catch (error) {
    if (error !== complete) {
      throw error;
    }

    return kase.result(recorder, { polls, components: game.components });
  } finally {
    await browser.dispose();
  }

  assert.fail('the game exited before it returned to the menu');
}
