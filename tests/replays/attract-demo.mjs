import { withRecordedSound } from '../adapters/recorded/recorded-sound.mjs';
import { recordedIdentity } from '../adapters/buttons.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Game } from '../../dist/game/game.js';
import { BrowserKeyboard } from '../../dist/keyboard/browser-keyboard.js';
import { PlayerUnit } from '../../dist/units/player/player.js';
import { loadRuntimeArtwork } from '../adapters/artwork.mjs';
import { withRecordedMenu } from '../adapters/recorded/recorded-menu.mjs';

const artwork = loadRuntimeArtwork();

/** The attract demo from the idle menu until it ends by `cause` (timeout, key or fire): what the baseline holds of it. */
export async function playDemo(cause) {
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
  const select = PlayerUnit.prototype.readSelection;

  PlayerUnit.prototype.readSelection = function () {
    const action = select.call(this);

    record(actions, 'input', recordedIdentity(action.identity));
    polls++;

    return action;
  };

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

  game.demo.finish = () => {
    expiries++;

    return finish();
  };

  withRecordedMenu(game);
  withRecordedSound(game);

  try {
    await assert.rejects(game.run(), (error) => error === completed);
  } finally {
    PlayerUnit.prototype.readSelection = select;
  }

  return {
    frames,
    polls,
    tick,
    draws,
    presentations,
    expiries,
    sound: sound.digest('hex'),
    actions: actions.digest('hex'),
  };
}
