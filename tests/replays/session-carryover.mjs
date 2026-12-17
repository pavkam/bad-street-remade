import assert from 'node:assert/strict';
import { BUNDLED_ARTWORK } from '../../dist/artwork/bundled-artwork.js';
import { Game } from '../../dist/game/game.js';
import { BrowserKeyboard } from '../../dist/keyboard/browser-keyboard.js';
import { displayedDigitsOf, recordedSessionOf } from '../adapters/session-probe.mjs';
import { replayClock } from './clock.mjs';
import { frameRecorder } from './frame-record.mjs';
import { withRecordedMenu } from '../adapters/recorded/recorded-menu.mjs';

// What the recorded session carried from one game to the next (the game's own starts each one fresh, and
// `recordedSessionOf` remembers what was left). A two-player game ends on player two's turn, the
// menu idles into the demo, the demo's player dies, and a new game starts from the menu with the keys of
// the first. Every picture presented from the first stage on is digested together with the cells that
// matter here: the lives, the turn, the number of players and the stage number each panel shows.
// It is a record of this game, not of the original: no random draw is needed (every one answers 0),
// and tests/fixtures/session-carryover.json was recorded before the session was restructured (#1038).
const DEMO_DEATH_FRAME = 5;

/** The game's key for a menu digit: [physical key, character]. */
function menuKey(digit) {
  return [`Digit${digit}`, digit];
}

export async function playCarryover() {
  const recorder = frameRecorder({ holds: 3 });
  const complete = Symbol('menu again');
  const clock = replayClock();
  let menuRequests = 0;
  let staged = false;
  let newGame = false;
  let demoFrames = 0;
  const trace = [];

  const game = new Game(
    { artwork: BUNDLED_ARTWORK },
    {
      randomInteger: () => 0,
      clock,
      keyboard: new BrowserKeyboard(),
      speaker: { playTone() {}, playNoise() {}, silence() {} },
      async waitMilliseconds() {},
      async yieldInput() {
        assert.fail('unexpected input wait');
      },
      present(picture) {
        if (staged) {
          const { lives, alternateLives, ordinal, playerCount, stageNumber } =
            recordedSessionOf(game);

          recorder.render(picture.pixels, [
            lives,
            alternateLives,
            ordinal,
            playerCount,
            ...displayedDigitsOf({ stageNumber }),
          ]);
        }
      },
      onBoundary(name, current) {
        const { keyboard } = current;
        const components = current;
        const { session, slots } = components;

        if (name === 'stage.setup') {
          staged = true;
        }

        if (name === 'menu.ready') {
          menuRequests++;
          trace.push(['menu', menuRequests, recordedSessionOf(current).playerCount]);

          // 1: choose two players, 2: start; 3: the menu after the game, left idle for the demo;
          // 4: the menu after the demo, start again; 5: the menu after the second game.
          const keys = { 1: '2', 2: '4', 4: '4' }[menuRequests];

          if (keys) {
            keyboard.press(...menuKey(keys));
            newGame = keys === '4';
          } else if (menuRequests === 5) {
            throw complete;
          }
        }

        if (name === 'stage.frame.after') {
          if (session.isDemo) {
            if (++demoFrames === DEMO_DEATH_FRAME) {
              slots.player.health = 0;
            }

            return;
          }

          if (newGame) {
            // Each player has one life: the game goes to player two and ends there.
            session.active.lives = 1;
            session.alternate.lives = 1;
            newGame = false;
          }

          slots.player.health = 0;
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

    return { ...recorder.finish(), trace };
  }

  assert.fail('the game exited before the second game ended');
}
