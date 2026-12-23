import assert from 'node:assert/strict';
import test from 'node:test';
import { ballBounce } from '../../dist/sounds/index.js';
import { startCast } from '../adapters/play-stage.mjs';

test('the dribbler is heard bouncing his ball until he is out of view', () => {
  const stage = startCast({ cast: [{ preset: 'dribbler', x: 200 }], playerX: 96 });
  const [, dribbler] = stage.game.playfield.units.present();
  const bounces = { seen: 0, unseen: 0 };
  let turnsUnseen = 0;

  dribbler.sound = (cue) => {
    assert.equal(cue, ballBounce);
    bounces[dribbler.isInView() ? 'seen' : 'unseen']++;
  };

  dribbler.beginBehavior({ create: () => dribbler.whenTimedOut() });

  const present = () => stage.game.playfield.units.present().includes(dribbler);

  while (present()) {
    turnsUnseen += Number(!dribbler.isInView());
    stage.update();
  }

  assert.ok(bounces.seen > 1);
  assert.ok(turnsUnseen > 8, 'he walks on for a stride once out of view');
  assert.equal(bounces.unseen, 0);
});
