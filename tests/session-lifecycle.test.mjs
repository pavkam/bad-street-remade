import { completionOfByte } from './adapters/stage-completion.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bonusCases, packedScore } from './pins/time-bonus/time-bonus-cases.mjs';
import { nameTilesOf, scoreOf, setProgress, setScore } from './adapters/session-probe.mjs';
import { runSession } from './adapters/street-game-fixture.mjs';

for (const graphics of ['cga', 'ega']) {
  test(`${graphics}: two-player deaths hand control back with independent remaining lives`, async () => {
    let stageEntries = 0;
    let openedPlayers = false;
    let frames = 0;

    await runSession(graphics, (name, game) => {
      const { session, entities } = game.components;

      if (name === 'menu.ready') {
        if (!openedPlayers) {
          game.keyboard.press('Digit2', '2');
          openedPlayers = true;
        } else {
          game.keyboard.press('Digit4', '4');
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
          [session.activePlayerOrdinal, session.active.lives, session.alternate.lives],
          expected,
        );

        return stageEntries === 3;
      }

      if (name === 'stage.frame.after') {
        frames++;

        if (frames === 5 || frames === 120) {
          entities.items[entities.playerEntitySlot].health = 0;
        }
      }
    });
  });

  for (const insert of [false, true]) {
    test(`${graphics}: final life returns to the menu ${insert ? 'after editing the high score' : 'with no qualifying score'}`, async () => {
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

      await runSession(graphics, (name, game) => {
        const { session, entities, highScores } = game.components;

        if (name === 'menu.ready') {
          game.keyboard.press('Digit4', '4');
        }

        if (name === 'stage.frame.after' && ++frames === 5) {
          session.active.lives = 1;
          entities.items[entities.playerEntitySlot].health = 0;
          scoresBefore = structuredClone(highScores.table.rows);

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
            assert.deepEqual(nameTilesOf(highScores.table.rows[0].name), [18, 19, 21]);
          } else {
            assert.deepEqual(highScores.table.rows, scoresBefore);
          }

          return true;
        }
      });
    });
  }

  for (const cause of ['countdown', 'death', 'key']) {
    test(`${graphics}: attract mode returns to the menu on ${cause}`, async () => {
      let frames = 0;
      let finished = false;

      await runSession(graphics, (name, game) => {
        const { session, entities } = game.components;

        if (name === 'menu.ready') {
          session.playerCount = 0;
          game.keyboard.press('Digit4', '4');
        }

        if (name === 'stage.frame.after' && ++frames === 5) {
          assert.equal(session.mode.kind, 'attract');

          if (cause === 'countdown') {
            game.attract.pollsLeft = 1;
          }

          if (cause === 'death') {
            entities.items[entities.playerEntitySlot].health = 0;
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
    test(`${graphics}: player ${bonus.player} enters street 2 with ${bonus.finalScore} points and ${bonus.finalLives} lives after the time bonus`, async () => {
      let frames = 0;

      await runSession(graphics, (name, game) => {
        const { session } = game.components;

        if (name === 'menu.ready') {
          session.playerCount = bonus.player;
          game.keyboard.press('Digit4', '4');
        }

        if (name !== 'stage.frame.after') {
          return;
        }

        frames++;

        if (session.active.streetId === 2) {
          assert.equal(session.active.lives, bonus.finalLives);
          assert.deepEqual(scoreOf(session.active), packedScore(bonus.finalScore));

          return true;
        }

        assert.ok(frames < 220, 'stage completion never awarded the time bonus');

        if (frames === 5) {
          // Player two's turn: the stage in progress moves into player two's record, which the ordinal names.
          session.activePlayerOrdinal = bonus.player;
          Object.assign(session.active, session.players[0]);
          Object.assign(session.active, {
            completion: completionOfByte(0),
            lives: bonus.lives,
          });
          setProgress(session.active, 1);
          setScore(session.active, packedScore(bonus.score));
          session.clock.secondsRemaining = bonus.seconds;
        }
      });
    });
  }
}
