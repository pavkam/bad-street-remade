import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PREFILL_COLUMNS } from '../dist/geometry.js';
import { screenLines } from './adapters/recording-surface.mjs';
import { runSession } from './adapters/street-game-fixture.mjs';
import { SHIPPED_ROUTE } from '../dist/streets/shipped-streets.js';

const routes = JSON.parse(readFileSync(new URL('./gameplay/streets.json', import.meta.url)));
// The order the streets are played in, by their place in the list. Clearing the last one wins.
const progression = SHIPPED_ROUTE.map((index) => index + 1);

/** Street ten, by its place in the list. */
const GYM = 9;

/**
 * Where the view stands still for the fight before each restart point: just past its mark. On ten a
 * biker still takes up the whole street when the Dribbler is due, so a player who only walks is not
 * held there. The script test covers the fight with room for him.
 */
const fightColumns = (streetIndex, checkpoint) =>
  routes[streetIndex]
    .slice(1, streetIndex === GYM ? 2 : undefined)
    .slice(checkpoint)
    .map(({ start }) => start + PREFILL_COLUMNS + 1);

for (const [streetIndex, route] of routes.entries()) {
  const level = streetIndex + 1;
  const displayed = progression.indexOf(level) + 1;
  const next = progression[displayed];

  for (const [checkpoint, start] of route.entries()) {
    test(`street ${level} from checkpoint ${checkpoint} ${checkpoint ? 'restarts after death and ' : ''}${next ? `reaches street ${next}` : 'wins the game'}`, async () => {
      const checkpoints = [];
      const pauses = [];
      const expected = route.slice(checkpoint);
      let entries = 0;
      let waiting = 0;
      let clearing = 0;
      let bonus = false;
      let previousColumn;
      let won = false;
      const assertStreetWalked = () => {
        assert.ok(clearing > 1, 'a clear delay precedes the bonus');
        assert.ok(bonus, 'completion and remaining time shown before the next stage');
        assert.deepEqual(
          checkpoints,
          expected.map((_, offset) => checkpoint + offset),
        );
        assert.deepEqual(pauses, fightColumns(streetIndex, checkpoint));
      };

      await runSession((name, game) => {
        const { session, playfield, keyboard } = game;
        const { active } = session;
        const { units, camera, encounter } = playfield;

        if (name === 'menu.ready') {
          keyboard.press('Digit3', '3');
        }

        if (name === 'stage.setup' && !entries) {
          Object.assign(active, { streetIndex, checkpoint, stageNumber: displayed });
        }

        if (name === 'frame.after' && clearing && !bonus) {
          const lines = screenLines(game).map(({ text }) => text);

          if (lines.includes('STAGE COMPLETE')) {
            assert.ok(
              lines.includes(
                `TIME BONUS 10 × ${String(session.secondsRemaining).padStart(3, ' ')}`,
              ),
            );
            bonus = true;
          }
        }

        if (name === 'game.won') {
          assert.equal(next, undefined, 'only the last street of the route wins');
          assert.equal(active.streetIndex, streetIndex);
          assert.equal(active.stageNumber, displayed);
          assertStreetWalked();
          won = true;
        }

        if (name === 'frame.after' && won) {
          const lines = screenLines(game).map(({ text }) => text);

          assert.ok(lines.includes('YOU WON'), 'the banner of a won game');
          assert.ok(lines.includes('BAD STREET IS SAFE'));

          return true;
        }

        if (name === 'stage.enter') {
          entries++;
          const restart = checkpoint > 0 && entries === 2;
          const advanced = entries > 1 && !restart;
          const opening = advanced ? routes[next - 1][0] : start;

          assert.equal(active.streetIndex, advanced ? next - 1 : streetIndex);
          assert.equal(playfield.encounter.street, game.streets[active.streetIndex]);
          assert.equal(active.stageNumber, advanced ? displayed + 1 : displayed);
          assert.equal(active.checkpoint, advanced ? 0 : checkpoint);
          assert.equal(active.lives, checkpoint && entries > 1 ? 4 : 5);
          assert.equal(units.player.health, 10);
          assert.equal(session.secondsRemaining, opening.seconds);
          assert.equal(camera.worldColumn, opening.start + PREFILL_COLUMNS);

          if (advanced) {
            assertStreetWalked();

            return true;
          }

          if (checkpoint && !restart) {
            units.player.health = 0;
          } else {
            keyboard.press('ArrowRight');
          }
        }

        if (name !== 'stage.frame.after' || (checkpoint && entries === 1)) {
          return;
        }

        if (checkpoints.at(-1) !== active.checkpoint) {
          checkpoints.push(active.checkpoint);
        }

        const column = camera.worldColumn;

        assert.ok(
          column >= (previousColumn ?? 0) && column <= start.gate,
          `scroll to column ${column}`,
        );
        previousColumn = column;

        if (active.stage === 'clearing') {
          assert.equal(column, start.gate);
          assert.equal(playfield.cleared, true);
          clearing++;
        }

        // Combat is exercised separately. Let guards block real movement for three turns
        // before clearing the roster. The script, camera and session advance themselves.
        if (encounter.state.scrollGate === 'encounter-paused') {
          if (!waiting) {
            assert.ok(units.countEnemies() > 0, 'a guard holds the street');
            pauses.push(column);
          }

          assert.equal(column, pauses.at(-1), 'the camera waits for the guard');

          if (++waiting <= 3) {
            return;
          }
        } else {
          waiting = 0;
        }

        for (const { state } of units.present()) {
          if (state !== units.player) {
            units.leave(state);
          }
        }
      });
    });
  }
}
