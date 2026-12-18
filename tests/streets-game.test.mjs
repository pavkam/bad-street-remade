import { completionOfByte } from './adapters/stage-completion.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { runSession } from './adapters/street-game-fixture.mjs';
import { activeEncounter } from './adapters/engine-views.mjs';

// The displayed eighth and ninth stages use content variants nine and eight.
const successors = [2, 3, 4, 5, 6, 7, 9, 10, 8, 6];

for (const [index, next] of successors.entries()) {
  const level = index + 1;
  const lastCheckpoint = [1, 2, 6, 7].includes(level) ? 1 : 2;

  for (let checkpoint = 0; checkpoint <= lastCheckpoint; checkpoint++) {
    const advance = checkpoint === 0;

    test(`street ${level} checkpoint ${checkpoint} ${advance ? 'enters its successor' : 'restarts after death'}`, async () => {
      let entries = 0;
      let frame = 0;

      await runSession((name, game) => {
        const { session, stage, units } = game;

        if (name === 'menu.ready') {
          game.keyboard.press('Digit3', '3');
        }

        if (name === 'stage.setup' && entries === 0) {
          const displayed = level === 9 ? 8 : level === 8 ? 9 : level;

          Object.assign(session.active, {
            streetIndex: level - 1,
            checkpoint,
            ...completionOfByte(250),
            stageNumber: displayed,
          });
        }

        if (name === 'stage.enter') {
          entries++;
          const variant = entries === 2 && advance ? next : level;

          assert.equal(session.active.streetIndex, variant - 1);
          assert.equal(activeEncounter(stage).street, game.streets[variant - 1]);
          assert.equal(session.active.checkpoint, checkpoint);

          return entries === 2;
        }

        if (name === 'stage.frame.after' && ++frame === 5) {
          if (advance) {
            Object.assign(session.active, completionOfByte(0));
          } else {
            units.player.health = 0;
          }
        }
      });
    });
  }
}
