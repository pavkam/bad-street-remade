import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { progressOf } from './adapters/session-probe.mjs';

// The original kept "a stage was passed" in both players' records and a hand-over copied the incoming
// record's value to both. The game keeps the value on the player whose turn it is. The adapter in
// tests/adapters/session-probe.mjs plays the two records; for every game a player can reach (no test
// sets the incoming record), the active player's value is the active record's after every step.
const STEPS = ['advance', 'hand over', 'advance', 'advance', 'hand over', 'hand over', 'advance'];

test('the active player earns the time bonus exactly when the active record of the two the original kept', () => {
  for (const count of [1, 2]) {
    for (let mask = 0; mask < 2 ** STEPS.length; mask++) {
      const { session } = new GameComponents({ randomInteger: () => 0 });

      session.playGame(count);
      session.startGame(session.mode);
      session.alternate.lives = 3;

      for (const [index, step] of STEPS.entries()) {
        // Each bit of the mask drops one step, so the orders of passes and hand-overs vary.
        if ((mask >> index) & 1) {
          continue;
        }

        if (step === 'advance') {
          session.advanceStageState();
        } else {
          session.switchPlayerState();
        }

        assert.equal(
          session.active.earnsTimeBonus,
          progressOf(session.active) !== 0,
          `${count} ${mask} ${index}`,
        );
        assert.equal(
          progressOf(session.alternate) !== 0,
          false,
          'the incoming record never holds a passed stage',
        );
      }
    }
  }
});
