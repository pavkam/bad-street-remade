import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { scoreOf, setScore } from './adapters/session-probe.mjs';
import { bonusCases, packedScore } from './pins/time-bonus/time-bonus-cases.mjs';
import { afterDeparture } from './pins/time-bonus/time-bonus-departures.mjs';

test('the remaining-time award preserves each player’s score and extra lives', () => {
  // No active HUD is a separate scoring case. The lives increase, but all ten
  // rounds complete because no lives bar was drawn.
  const hiddenBar = {
    player: 0,
    lives: 2,
    score: 49_999,
    seconds: 1,
    finalScore: 50_009,
    finalLives: 5,
  };

  for (const bonus of [...bonusCases.map(afterDeparture), hiddenBar]) {
    const game = new GameComponents();

    game.session.activePlayerOrdinal = bonus.player;
    game.session.active.lives = bonus.lives;
    setScore(game.session.active, packedScore(bonus.score));
    game.score.awardTimeBonus(bonus.seconds, () => game.hud.drawActivePlayerLives(() => {}));

    const description = `P${bonus.player}, starting score ${bonus.score}, lives ${bonus.lives}, time ${bonus.seconds}`;

    assert.deepEqual(scoreOf(game.session.active), packedScore(bonus.finalScore), description);
    assert.equal(game.session.active.lives, bonus.finalLives, description);
  }
});
