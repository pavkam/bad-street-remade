import { completionOfByte } from './adapters/stage-completion.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bonusCases, packedScore } from './pins/time-bonus/time-bonus-cases.mjs';
import {
  copyPlayer,
  nameTilesOf,
  ordinalOfTurn,
  scoreOf,
  setProgress,
  setScore,
  turnOfOrdinal,
} from './adapters/session-probe.mjs';
import { runSession } from './adapters/street-game-fixture.mjs';

test(`two-player deaths hand control back with independent remaining lives`, async () => {
  let stageEntries = 0;
  let openedPlayers = false;
  let frames = 0;

  await runSession((name, game) => {
    const {
      session,
      playfield: { units },
    } = game;

    if (name === 'menu.ready') {
      if (!openedPlayers) {
        game.keyboard.press('Digit2', '2');
        openedPlayers = true;
      } else {
        game.keyboard.press('Digit3', '3');
      }
    }

    if (name === 'stage.enter') {
      stageEntries++;
      const expected = [
        [1, 5, 5],
        [2, 5, 4],
        [1, 4, 4],
      ][stageEntries - 1];

      assert.deepEqual(
        [ordinalOfTurn(session.turn), session.active.lives, session.alternate.lives],
        expected,
      );

      return stageEntries === 3;
    }

    if (name === 'stage.frame.after') {
      frames++;

      if (frames === 5 || frames === 120) {
        units.player.health = 0;
      }
    }
  });
});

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
          setScore(session.active, 0x99_9999);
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
          assert.deepEqual(nameTilesOf(highScores.rows[0].name), [18, 19, 21]);
        } else {
          assert.deepEqual(highScores.rows, scoresBefore);
        }

        return true;
      }
    });
  });
}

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
  test(`player ${bonus.player} enters street 2 with ${bonus.finalScore} points and ${bonus.finalLives} lives after the time bonus`, async () => {
    let choosePlayers = bonus.player === 2;
    let frames = 0;

    await runSession((name, game) => {
      const { session } = game;

      if (name === 'menu.ready') {
        if (choosePlayers) {
          choosePlayers = false;
          game.keyboard.press('Digit2', '2');
          game.keyboard.release('Digit2');

          return;
        }

        game.keyboard.press('Digit3', '3');
      }

      if (name !== 'stage.frame.after') {
        return;
      }

      frames++;

      if (session.active.streetIndex === 1) {
        assert.equal(session.active.lives, bonus.finalLives);
        assert.deepEqual(scoreOf(session.active), packedScore(bonus.finalScore));

        return true;
      }

      assert.ok(frames < 220, 'stage completion never awarded the time bonus');

      if (frames === 5) {
        // Player two's turn: the stage in progress moves into player two's record, which the ordinal names.
        session.turn = turnOfOrdinal(bonus.player);
        copyPlayer(session.active, session.players[0]);
        Object.assign(session.active, {
          ...completionOfByte(0),
          lives: bonus.lives,
        });
        setProgress(session.active, 1);
        setScore(session.active, packedScore(bonus.score));
        session.secondsRemaining = bonus.seconds;
      }
    });
  });
}

for (const winner of ['first', 'second']) {
  test(`${winner} player keeps a cleared street across a lost life and another player's turn`, async () => {
    let chosePlayers = false;
    let cleared = false;
    let passed = false;

    await runSession((name, game) => {
      const { session, keyboard } = game;

      if (name === 'menu.ready') {
        const key = chosePlayers ? '3' : '2';

        keyboard.press(`Digit${key}`, key);
        chosePlayers = true;
      }

      if (name !== 'stage.enter') {
        return;
      }

      if (session.turn === winner && cleared) {
        assert.ok(passed);
        assert.equal(session.active.streetIndex, 1);
        assert.equal(session.active.stageNumber, 2);
        assert.equal(session.active.lives, 4);
        assert.equal(session.active.score, 0, 'no time bonus after losing the life');
        assert.equal(session.alternate.streetIndex, 0);

        return true;
      }

      if (session.turn === winner) {
        // The player leaves on the same turn that the final guard falls.
        session.active.startClearing();
        game.playfield.units.leave(game.playfield.units.player);
        cleared = true;

        return;
      } else if (cleared) {
        assert.equal(session.active.streetIndex, 0);
        assert.equal(session.alternate.stage, 'cleared');
        passed = true;
      }

      game.playfield.units.player.health = 0;
    });
  });
}
