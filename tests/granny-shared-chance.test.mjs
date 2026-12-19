import { game as createGame } from '../dist/game/game.js';
import { grannyState, purseProgress } from '../dist/units/enemies/granny.js';
// One chance for all grannies: the latest to start her patrol sets
// it and every granny rolls against it, so a second granny's patrol changes what the first rolls.
import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { bringIn } from './adapters/street-units.mjs';

test('the first granny rolls against the chance the second granny set', () => {
  let draw = 0;
  const { game, unit: first } = actorFixture('granny-from-right', () => draw);
  const second = bringIn(game, 'granny-from-right');

  // Step 0 of the bonus counter is no chance; step 4 is 70 in 100 (a draw of 60 or more).
  game.session.active.unitProgress(purseProgress).progress = 0;
  first.setPurseChanceForAllGrannies();
  assert.equal(game.cast.shared(grannyState).throwChancePercent, 0);

  // The first granny is still rolling when the second starts her patrol at a higher step.
  game.session.active.unitProgress(purseProgress).progress = 16;
  second.setPurseChanceForAllGrannies();
  assert.equal(game.cast.shared(grannyState).throwChancePercent, 70);

  // A draw of 130 throws for the first granny too. Had each granny her own chance, hers would be 0.
  draw = 130;
  assert.equal(first.chance(game.cast.shared(grannyState).throwChancePercent), true);
  draw = 59;
  assert.equal(first.chance(game.cast.shared(grannyState).throwChancePercent), false);
});

test('families choose which values survive a turn, a street or a session', () => {
  const game = createGame();
  const session = game.newGame(2);
  const visits = () => ({ count: 0 });

  game.startSession(session);
  const first = bringIn(game, 'granny-from-left');

  first.whenStruck();
  first.game.shared(visits).count++;
  first.game.forPlayer(visits).count++;
  assert.equal(first.game.forPlayer(purseProgress).progress, 3);

  session.passTurn();
  game.loadStreet();
  const second = bringIn(game, 'granny-from-left');

  assert.equal(second.game.shared(visits).count, 1);
  assert.equal(second.game.forPlayer(visits).count, 0);
  assert.equal(second.game.forPlayer(purseProgress).progress, 0);
  session.passTurn();
  game.loadStreet();
  const next = bringIn(game, 'granny-from-right');

  assert.equal(next.game.forPlayer(purseProgress).progress, 3);
  assert.equal(next.game.forPlayer(visits).count, 1);

  game.startSession(game.newGame(1));
  const fresh = bringIn(game, 'granny-from-right');

  assert.equal(fresh.game.forPlayer(purseProgress).progress, 0);
  assert.equal(fresh.game.shared(visits).count, 1);
  assert.equal(createGame().cast.shared(visits).count, 0);
  assert.throws(() => fresh.game.shared('bad'), TypeError);
  assert.throws(() => fresh.game.forPlayer(() => null), TypeError);
});
