import { maskOf, recordedIdentity } from './adapters/buttons.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BadstrGame } from '../dist/game/controller.js';
import { GameComponents } from '../dist/game/components.js';
import { resetSessionWorkspace } from '../dist/game/session/reset.js';
import { PlayerActor } from '../dist/game/actors/player/actor.js';
import { loadRuntimeArtwork } from './adapters/artwork.mjs';
import { replayCanvas } from './replays/visible.mjs';

const artwork = loadRuntimeArtwork();
const reference = JSON.parse(
  readFileSync(new URL('./fixtures/attract-demo.json', import.meta.url)),
);

// Original 40B3, with 0061 returning draws 0 through 15 in order.
// These runs count the selection poll itself. Consecutive identical moves still draw again.
test('the attract player holds each original choice for its measured number of input polls', () => {
  let draws = 0;
  const game = new GameComponents((limit) => {
    assert.equal(limit, 16);

    return draws++ % limit;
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
        maskOf(game.input.readDemoButtons()),
        buttons,
        `choice ${index}, poll ${poll + 1}`,
      );
      assert.equal(draws, index + 1);
    }
  }

  game.input.readDemoButtons();
  resetSessionWorkspace(game);
  game.input.readDemoButtons();
  assert.equal(draws, choices.length + 2, 'a fresh session immediately draws its own move');
});

for (const graphics of ['cga', 'ega']) {
  for (const cause of ['timeout', 'key', 'fire']) {
    test(`${graphics} idle menu runs the attract demo until ${cause}`, async (t) => {
      const display = createHash('sha256');
      const sound = createHash('sha256');
      const actions = createHash('sha256');
      const completed = Symbol('returned to menu');
      let tick = 0;
      let draws = 0;
      let frames = 0;
      let polls = 0;
      let presentations = 0;
      let expiries = 0;
      const record = (hash, ...fields) =>
        hash.update(JSON.stringify([tick, ...fields])).update('\n');
      const browser = replayCanvas(({ data, width, height }) => {
        presentations++;
        record(display, width, height);
        display.update(data);
      });

      t.after(() => browser.dispose());
      const select = PlayerActor.prototype.readSelection;

      t.mock.method(PlayerActor.prototype, 'readSelection', function (controls) {
        const action = select.call(this, controls);

        record(actions, 'input', recordedIdentity(action.identity));
        polls++;

        return action;
      });

      const game = new BadstrGame(artwork, {
        graphics,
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
        speaker: {
          playTone(hz) {
            record(sound, 'tone', hz);
          },
          playNoise(ms) {
            record(sound, 'noise', ms);
          },
          silence() {
            record(sound, 'silence');
          },
        },
        async waitMilliseconds() {},
        async yieldInput() {
          assert.fail('unexpected input wait');
        },
        present(video, mode) {
          browser.present(video, mode);
        },
        onBoundary(name, current) {
          if (name === 'stage.frame.after') {
            frames++;
            assert.equal(current.components.session.mode.kind, 'attract');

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
      const finish = game.attract.finish.bind(game.attract);

      t.mock.method(game.attract, 'finish', () => {
        expiries++;

        return finish();
      });
      await assert.rejects(game.run(), (error) => error === completed);
      // Frozen game at dos-verification-v1, run with these same controls and draws.
      assert.deepEqual(
        {
          frames,
          polls,
          tick,
          draws,
          presentations,
          expiries,
          display: display.digest('hex'),
          sound: sound.digest('hex'),
          actions: actions.digest('hex'),
        },
        reference[`${graphics}/${cause}`],
      );
    });
  }
}
