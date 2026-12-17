import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../dist/game/game.js';
import { scoreOf, setScore } from './adapters/session-probe.mjs';
import { bonusCases, packedScore } from './pins/time-bonus/time-bonus-cases.mjs';
import { afterDeparture } from './pins/time-bonus/time-bonus-departures.mjs';

test('the remaining-time award preserves each player’s score and extra lives', () => {
  for (const bonus of bonusCases.map(afterDeparture)) {
    const game = new Game();

    game.session.activePlayerOrdinal = bonus.player;
    game.session.active.lives = bonus.lives;
    setScore(game.session.active, packedScore(bonus.score));
    game.session.awardTimeBonus(bonus.seconds);

    const description = `P${bonus.player}, starting score ${bonus.score}, lives ${bonus.lives}, time ${bonus.seconds}`;

    assert.deepEqual(scoreOf(game.session.active), packedScore(bonus.finalScore), description);
    assert.equal(game.session.active.lives, bonus.finalLives, description);
  }
});
