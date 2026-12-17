import { withRecordedSound } from './adapters/recorded/recorded-sound.mjs';
import { maskOf, recordedIdentity } from './adapters/buttons.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../dist/game.js';
import { BrowserKeyboard } from '../dist/keyboard/browser-keyboard.js';
import { PlayerActor } from '../dist/actors/player/player.js';
import { loadRuntimeArtwork } from './adapters/artwork.mjs';
import { RECORDED_HALF } from './graphics.mjs';
import { withRecordedMenu } from './adapters/recorded/recorded-menu.mjs';

const artwork = loadRuntimeArtwork();
const reference = JSON.parse(
  readFileSync(new URL('./fixtures/attract-demo.json', import.meta.url)),
);

// Original 40B3, with 0061 returning draws 0 through 15 in order.
// These runs count the selection poll itself. Consecutive identical moves still draw again.
test('the attract player holds each original choice for its measured number of input polls', () => {
  let draws = 0;
  const game = new Game({
    randomInteger: (limit) => {
      assert.equal(limit, 16);

      return draws++ % limit;
    },
  });
  const choices = [
    [8, 7],
    [8, 7],
    [8, 7],
    [4, 6],
    [1, 1],
    [9, 1],
    [2, 6],
    [17, 1],
    [17, 1],
    [17, 1],
    [17, 1],
    [24, 1],
    [24, 1],
    [20, 1],
    [20, 1],
    [20, 1],
  ];

  for (const [index, [buttons, polls]] of choices.entries()) {
    for (let poll = 0; poll < polls; poll++) {
      assert.equal(
        maskOf(game.demoPlayer.readButtons()),
        buttons,
        `choice ${index}, poll ${poll + 1}`,
      );
      assert.equal(draws, index + 1);
    }
  }

  let freshDraws = 0;
  const fresh = new Game({
    randomInteger: () => {
      freshDraws++;

      return 0;
    },
  });

  fresh.demoPlayer.readButtons();
  assert.equal(freshDraws, 1, 'a new game draws its own move at once');
});

for (const cause of ['timeout', 'key', 'fire']) {
  test(`idle menu runs the attract demo until ${cause}`, async (t) => {
    const sound = createHash('sha256');
    const actions = createHash('sha256');
    const completed = Symbol('returned to menu');
    let tick = 0;
    let draws = 0;
    let frames = 0;
    let polls = 0;
    let presentations = 0;
    let expiries = 0;
    const record = (hash, ...fields) => hash.update(JSON.stringify([tick, ...fields])).update('\n');
    const select = PlayerActor.prototype.readSelection;

    t.mock.method(PlayerActor.prototype, 'readSelection', function () {
      const action = select.call(this);

      record(actions, 'input', recordedIdentity(action.identity));
      polls++;

      return action;
    });

    const game = new Game(
      { artwork },
      {
        randomInteger(limit) {
          const choice = draws++ % limit;

          record(actions, 'draw', limit, choice);

          return choice;
        },
        clock: {
          readTick: () => tick,
          async waitForNextTick() {
            assert.ok(tick < 1000, 'demo returned to the menu on time');

            return ++tick;
          },
        },
        keyboard: new BrowserKeyboard(),
        speaker: {
          playTone(hz) {
            record(sound, 'tone', hz);
          },
          playNoise({ milliseconds }) {
            record(sound, 'noise', milliseconds);
          },
          silence() {
            record(sound, 'silence');
          },
        },
        async waitMilliseconds() {},
        async yieldInput() {
          assert.fail('unexpected input wait');
        },
        present() {
          presentations++;
        },
        onBoundary(name, current) {
          if (name === 'stage.frame.after') {
            frames++;
            assert.equal(current.session.isDemo, true);

            if (frames === 14 && cause === 'key') {
              current.keyboard.press('KeyA', 'a');
            }

            if (frames === 14 && cause === 'fire') {
              current.keyboard.press('Numpad5');
            }
          }

          if (name === 'menu.enter' && frames > 0) {
            throw completed;
          }
        },
      },
    );
    const finish = game.demo.finish.bind(game.demo);

    t.mock.method(game.demo, 'finish', () => {
      expiries++;

      return finish();
    });
    withRecordedMenu(game);
    withRecordedSound(game);
    await assert.rejects(game.run(), (error) => error === completed);
    // Frozen game at dos-verification-v1, run with these same controls and draws. What its pictures
    // looked like (`display`) is not compared: the game's artwork is its own.
    const { display, ...recorded } = reference[`${RECORDED_HALF}/${cause}`];

    assert.ok(display);
    assert.deepEqual(
      {
        frames,
        polls,
        tick,
        draws,
        presentations,
        expiries,
        sound: sound.digest('hex'),
        actions: actions.digest('hex'),
      },
      recorded,
    );
  });
}
