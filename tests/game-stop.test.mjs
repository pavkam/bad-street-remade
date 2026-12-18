import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

for (const screen of ['splash', 'title', 'menu', 'stage card', 'street', 'demo', 'name entry']) {
  test(`stopping during a clock wait on the ${screen} ends the run without another picture`, async () => {
    let current = 'splash';
    let atStop;
    const { environment, presenter, speaker } = testHost({
      onPicture(picture) {
        if (picture === STAND_IN_DISPLAY.artwork.title) {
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
          game.units.player.health = 0;
        } else if (name === 'high-score.key') {
          current = 'name entry';
        }
      },
      onWait() {
        assert.equal(atStop, undefined, 'the game waited again after stop');

        if (current === screen) {
          atStop = presenter.presented;
          game.stop();
          assert.equal(speaker.requests.at(-1).kind, 'silence');
        }
      },
    });
    const game = createGame(STAND_IN_DISPLAY, environment);

    await game.run();
    assert.equal(game.isStopped(), true);
    assert.equal(presenter.presented, atStop);
    assert.equal(game.highScoreScreen.nameEntry, undefined);
  });
}

test('stopping while waiting for the attack key to be released exits the high scores', async () => {
  const { environment, presenter } = testHost();
  const game = createGame(STAND_IN_DISPLAY, environment);

  game.startSession(game.newGame(1));
  game.keyboard.press('Enter');
  environment.yieldInput = async () => {
    assert.equal(game.isStopped(), false, 'the game waited for input again after stop');
    game.stop();
  };

  await game.highScoreScreen.run(500_000);
  assert.equal(game.isStopped(), true);
  assert.equal(presenter.presented, 0);
});

test('stopping during a shake restores the camera without presenting the still frame', async () => {
  const { environment, presenter } = testHost();
  const game = createGame(STAND_IN_DISPLAY, environment);

  environment.waitMilliseconds = async () => game.stop();
  game.response.requestShake();
  await game.renderFrame();
  assert.equal(game.isStopped(), true);
  assert.equal(game.camera.shaken, false);
  assert.equal(presenter.presented, 1);
});
