import { impact } from '../dist/sounds/impact.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

for (const screen of ['splash', 'title', 'menu', 'stage card', 'street', 'demo', 'name entry']) {
  test(`stopping during a clock wait on the ${screen} ends the run without another picture`, async () => {
    let current = 'splash';
    let atStop;
    const host = testHost({
      onPicture(picture) {
        if (current === 'splash' && picture !== STAND_IN_DISPLAY.artwork.splash) {
          current = 'title';
        }
      },
      onBoundary(name, game) {
        assert.equal(game.isStopped(), false, name);

        if (name === 'menu.ready') {
          current = 'menu';

          if (screen !== 'menu' && screen !== 'demo') {
            game.keyboard.press('Digit3', '3');
          }
        } else if (name === 'stage.setup') {
          current = 'stage card';
        } else if (name === 'stage.enter') {
          current = game.session.isDemo ? 'demo' : 'street';
        } else if (
          name === 'stage.frame.after' &&
          screen === 'name entry' &&
          current === 'street'
        ) {
          current = 'last life';
          game.session.active.lives = 1;
          game.session.active.score = 500_000;
          game.playfield.units.player.health = 0;
        } else if (name === 'high-score.key') {
          current = 'name entry';
        }
      },
      onWait() {
        assert.equal(atStop, undefined, 'the game waited again after stop');

        if (current === screen) {
          atStop = renderer.presented;
          game.stop();
          assert.equal(speaker.requests.at(-1).kind, 'silence');
        }
      },
    });
    const { renderer, speaker } = host;
    const game = createGame({ ...STAND_IN_DISPLAY, ...host });

    await game.run();
    assert.equal(game.isStopped(), true);
    assert.equal(renderer.presented, atStop);
    assert.equal(game.highScores.entry, undefined);
  });
}

test('stopping while waiting for the attack key to be released exits the high scores', async () => {
  const host = testHost();
  const { renderer } = host;
  const game = createGame({ ...STAND_IN_DISPLAY, ...host });

  game.startSession(game.newGame(1));
  game.keyboard.press('Enter');
  host.clock.waitMilliseconds = async (ms) => {
    assert.equal(ms, 0);
    assert.equal(game.isStopped(), false, 'the game waited for input again after stop');
    game.stop();
  };

  await game.highScores.show(500_000);
  assert.equal(game.isStopped(), true);
  assert.equal(renderer.presented, 0);
});

test('stopping during a shake restores the camera without presenting the still frame', async () => {
  const host = testHost();
  const { renderer } = host;
  const game = createGame({ ...STAND_IN_DISPLAY, ...host });

  host.clock.waitMilliseconds = async (ms) => {
    assert.equal(ms, impact.milliseconds);
    assert.equal(host.speaker.requests.at(-1).kind, 'noise');
    game.stop();
  };

  game.playfield.camera.requestShake();
  await game.playfield.step();
  assert.equal(game.isStopped(), true);
  assert.equal(game.playfield.camera.shaken, false);
  assert.equal(renderer.presented, 1);
});
