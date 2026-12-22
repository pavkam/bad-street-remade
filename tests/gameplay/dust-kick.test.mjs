import assert from 'node:assert/strict';
import test from 'node:test';
import { unitKinds } from '../adapters/shipped.mjs';
import { startCast } from '../adapters/play-stage.mjs';

const dust = unitKinds.player.hits.dustKick;

test('dirt in the eyes stops a thug for more than a second and costs him nothing', () => {
  const stage = startCast({ cast: [{ preset: 'thug-from-right', x: 180 }] });
  const [player, thug] = stage.game.playfield.units.present();

  stage.update(6);

  const health = thug.state.health;

  thug.receiveHit(player, dust);
  stage.update(2);

  const stoppedAt = thug.state.x;

  // A second later he has not moved, and the player has not been touched.
  stage.update(18);
  assert.equal(thug.state.x, stoppedAt);
  assert.equal(thug.state.health, health);
  assert.equal(stage.game.session.active.score, 10);

  // Then he sees again and comes on.
  assert.notEqual(
    stage.until(() => thug.state.x !== stoppedAt, 60),
    null,
  );
});

test('a blinded thug can be struck: the blow is answered as usual', () => {
  const stage = startCast({ cast: [{ preset: 'thug-from-right', x: 140 }] });
  const [player, thug] = stage.game.playfield.units.present();

  stage.update(6);
  thug.receiveHit(player, dust);
  stage.update(6);

  const health = thug.state.health;

  thug.receiveHit(player, unitKinds.player.hits.slap);
  stage.update(4);
  assert.equal(thug.state.health, health - 1);
});

test('dirt thrown at the old man counts as laying a hand on him', () => {
  const stage = startCast({ cast: [{ preset: 'old-man-from-right', x: 260 }] });
  const [player, oldMan] = stage.game.playfield.units.present();

  oldMan.receiveHit(player, dust);
  stage.update(40);
  stage.timeout('old-man');
  assert.notEqual(
    stage.until(() => !stage.present('old-man')),
    null,
  );
  assert.equal(stage.game.session.active.score, 0);
});
