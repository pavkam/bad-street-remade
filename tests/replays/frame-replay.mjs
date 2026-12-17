import assert from 'node:assert/strict';
import { ORIGINAL_ARTWORK } from '../adapters/original-artwork.mjs';
import { Game } from '../../dist/game/game.js';
import { BrowserKeyboard } from '../../dist/keyboard/browser-keyboard.js';
import { pendingKeys } from '../adapters/engine-views.mjs';
import { gameKey } from './frame-keys.mjs';
import { replayClock } from './clock.mjs';
import { withRecordedMenu } from '../adapters/recorded/recorded-menu.mjs';
// Gives the session the original's names for its cells, which the cases' summaries read.
import '../adapters/session-probe.mjs';

// Plays one case on the game as tools/reference/observations/frame-recording.mjs plays it on the original:
// the same menu keys, the same keys at each poll of the high-score name entry, the same seeds at the same
// stage frames, the original's random draws, and every presented picture from the case's first frame on.
// A case holds (see the original's side for the shared fields):
//   menuKeys   [[code, character]] pressed at the first menu requests; the next request ends the run
//   pollKeys   { boundary, keys }: at each GameBoundary 'boundary', the next entry of 'keys'
//              ([code, character] or null) is pressed and released
//   onFrame    (components, frame): called after each stage frame
//   summary    (components, game): the cells of a presented picture, an array
//   skipPresent (components, presents): true for a present that the original has no render for
//   recorder   () => a recorder
//   result     (recorder, { polls, components })
export const FIRST_SEED_FRAME = 5;

export async function replayFrames(kase, random) {
  let drawn = 0;
  const recorder = kase.recorder();
  const complete = Symbol('menu again');
  const clock = replayClock();
  let menuRequests = 0;
  let frame = 0;
  let polls = 0;
  let presents = 0;
  let renders = 0;
  const releases = [];
  let staged = false;

  const game = new Game(
    { artwork: ORIGINAL_ARTWORK },
    {
      randomInteger(limit) {
        const [bound, value] =
          random[drawn++] ?? assert.fail('more random draws than the original made');

        assert.equal(limit, bound, `random draw ${drawn}`);

        return value;
      },
      clock,
      keyboard: new BrowserKeyboard(),
      speaker: { playTone() {}, playNoise() {}, silence() {} },
      async waitMilliseconds() {},
      async yieldInput() {
        assert.fail('unexpected input wait');
      },
      present(picture) {
        presents++;

        if (staged && frame >= (kase.observeFromFrame ?? FIRST_SEED_FRAME)) {
          const components = game;

          if (kase.skipPresent?.(components, presents)) {
            return;
          }

          recorder.render(picture.pixels, kase.summary(components, game));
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
        const { keyboard } = current;
        const components = current;

        // The title and the splash are presented before the menu; the original's renders start at the menu.
        if (name === 'stage.setup' || (name === 'menu.enter' && kase.observeBeforeStage)) {
          staged = true;
        }

        if (name === 'menu.ready' && kase.menuKeys) {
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
        if (kase.pollKeys && name === kase.pollKeys.boundary && pendingKeys(keyboard) === 0) {
          const key = kase.pollKeys.keys[polls++];

          if (key) {
            keyboard.press(key[0], key[1]);
            keyboard.release(key[0]);
          }
        }

        if (name === 'stage.frame.after') {
          frame++;
          kase.onFrame(components, frame);
        }
      },
    },
  );

  withRecordedMenu(game);

  try {
    await game.run();
  } catch (error) {
    if (error !== complete) {
      throw error;
    }

    return kase.result(recorder, { polls, components: game });
  }

  assert.fail('the game exited before it returned to the menu');
}
