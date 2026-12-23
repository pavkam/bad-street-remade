import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bonusCases } from './pins/time-bonus/time-bonus-cases.mjs';
import { drawnBy } from './adapters/recording-surface.mjs';
import { runSession } from './adapters/street-game-fixture.mjs';
import { fighter } from './adapters/shipped.mjs';

for (const insert of [false, true]) {
  test(`final life returns to the menu ${insert ? 'after editing the high score' : 'with no qualifying score'}`, async () => {
    const keys = [
      ['KeyA', 'A'],
      ['KeyB', 'B'],
      ['KeyC', 'C'],
      ['Backspace', '\b'],
      ['KeyD', 'D'],
      ['Enter', '\r'],
    ];
    let typed = 0;
    let frames = 0;
    let scoresBefore;

    await runSession((name, game) => {
      const {
        session,
        playfield: { units },
        highScores,
      } = game;

      if (name === 'menu.ready') {
        game.keyboard.press('Digit3', '3');
      }

      if (name === 'stage.frame.after' && ++frames === 5) {
        session.active.lives = 1;
        units.player.health = 0;
        scoresBefore = structuredClone(highScores.rows);

        if (insert) {
          session.active.score = 999_999;
        }
      }

      if (name === 'high-score.key' && typed < keys.length) {
        const [key, character] = keys[typed++];

        game.keyboard.press(key, character);
        game.keyboard.release(key);
      }

      if (name === 'menu.enter' && scoresBefore) {
        assert.equal(typed, insert ? keys.length : 0);

        if (insert) {
          assert.equal(highScores.rows[0].name, 'ABD');
        } else {
          assert.deepEqual(highScores.rows, scoresBefore);
        }

        return true;
      }
    });
  });
}

test('a stage begins with full teeth and no opponent on the panel, whatever the last one left', async () => {
  const pictures = (game) => drawnBy(game.hud).filter(({ kind }) => kind === 'picture');
  let first;
  let frames = 0;

  await runSession((name, game) => {
    const { active } = game.session;

    if (name === 'menu.ready') {
      game.keyboard.press('Digit3', '3');
    }

    if (name === 'stage.enter') {
      if (first) {
        assert.equal(active.stageNumber, 2);
        assert.deepEqual(pictures(game), first);

        return true;
      }

      first = pictures(game);
    }

    if (name === 'stage.frame.after' && ++frames === 5) {
      game.hud.showStamina(3, fighter('thug', 2));
      assert.notDeepEqual(pictures(game), first);
      game.playfield.units.player.health = 3;
      active.stage = 'clearing';
      active.clearMillisecondsLeft = 1;
    }

    return false;
  });
});

test('every demo starts with the panel of a fresh game, also after a game was played', async () => {
  let frames = 0;
  let fresh;
  let played = false;

  await runSession((name, game) => {
    if (name === 'menu.ready' && fresh && !played) {
      game.keyboard.press('Digit3', '3');
      game.keyboard.release('Digit3');
    }

    if (name === 'stage.setup' && game.session.isDemo) {
      // The second demo would show another street and its number.
      Object.assign(game.session.active, { streetIndex: 0, stageNumber: 1 });
    }

    if (name !== 'stage.frame.after' || ++frames < 5) {
      return false;
    }

    frames = 0;

    if (game.session.isDemo) {
      fresh ??= drawnBy(game.hud);
      assert.deepEqual(drawnBy(game.hud), fresh);
    } else {
      // Leave a panel behind that differs in every part.
      played = true;
      game.hud.showPlayer({ score: 4200, lives: 2, stage: 7 });
      assert.notDeepEqual(drawnBy(game.hud), fresh);
    }

    if (played && game.session.isDemo) {
      return true;
    }

    // The first demo and the game are left for the menu.
    game.pause = async () => 'to-menu';
    game.keyboard.press('Escape');
    game.keyboard.release('Escape');

    return false;
  });
});

for (const cause of ['countdown', 'death', 'key']) {
  test(`attract mode returns to the menu on ${cause}`, async () => {
    let frames = 0;
    let finished = false;

    await runSession((name, game) => {
      const {
        session,
        playfield: { units },
      } = game;

      if (name === 'stage.frame.after' && ++frames === 5) {
        assert.equal(session.isDemo, true);

        if (cause === 'countdown') {
          session.demoMillisecondsLeft = 1;
        }

        if (cause === 'death') {
          units.player.health = 0;
        }

        if (cause === 'key') {
          game.keyboard.press('KeyA', 'A');
        }

        finished = true;
      }

      return name === 'menu.enter' && finished;
    });
  });
}

for (const bonus of bonusCases) {
  test(`a player on ${bonus.score} points with ${bonus.lives} lives enters street 2 with ${bonus.finalScore} points and ${bonus.finalLives} lives after the time bonus`, async () => {
    let frames = 0;

    await runSession((name, game) => {
      const { session } = game;

      if (name === 'menu.ready') {
        game.keyboard.press('Digit3', '3');
      }

      if (name !== 'stage.frame.after') {
        return;
      }

      frames++;

      if (session.active.streetIndex === 1) {
        assert.equal(session.active.lives, bonus.finalLives);
        assert.equal(session.active.score, bonus.finalScore);

        return true;
      }

      assert.ok(frames < 220, 'stage completion never awarded the time bonus');

      if (frames === 5) {
        Object.assign(session.active, {
          stage: 'clearing',
          clearMillisecondsLeft: 0,
          lives: bonus.lives,
          score: bonus.score,
        });
        session.secondsRemaining = bonus.seconds;
      }
    });
  });
}
