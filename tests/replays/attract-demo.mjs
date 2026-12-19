import { font } from '../adapters/node-font.mjs';
import { withRecordedSound } from '../adapters/recorded/recorded-sound.mjs';
import { recordedIdentity } from '../adapters/buttons.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { recordedGame } from '../adapters/visible-frames.mjs';
import { loadRuntimeArtwork } from '../adapters/artwork.mjs';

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
  const game = recordedGame({
    artwork,
    font,
    randomInteger(limit) {
      const choice = draws++ % limit;

      record(actions, 'draw', limit, choice);

      return choice;
    },
    clock: {
      async waitMilliseconds(ms) {
        assert.ok(ms > 0, 'unexpected input wait');
      },
      readTick: () => tick,
      async waitForNextTick() {
        assert.ok(tick < 1000, 'demo returned to the menu on time');

        return ++tick;
      },
    },
    speaker: {
      playTones([hz]) {
        record(sound, 'tone', hz);
      },
      playNoise({ milliseconds }) {
        record(sound, 'noise', milliseconds);
      },
      silence() {
        record(sound, 'silence');
      },
    },
    renderer: {
      render() {
        presentations++;
      },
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
  });
  const finish = game.lobby.finishDemo;

  game.lobby.finishDemo = () => {
    expiries++;

    return finish();
  };

  withRecordedSound(game);

  const { loadStreet } = game;

  game.loadStreet = () => {
    const field = loadStreet();
    const { admit } = field.units;

    field.units.admit = (state) => {
      const unit = admit(state);

      if (state === field.units.player) {
        const select = unit.readSelection;

        unit.readSelection = () => {
          const action = select();

          record(actions, 'input', recordedIdentity(action.identity));
          polls++;

          return action;
        };
      }

      return unit;
    };

    return field;
  };

  await assert.rejects(game.run(), (error) => error === completed);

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
