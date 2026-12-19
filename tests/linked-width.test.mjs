// A blow's anchor correction reads the width the partner holds. A broadcast links every actor to
// its sender, which can leave (a bomb after its blast): the width is then the last it held, which the
// partnership remembers, since one that has left holds no size. (Over the compare-builds interventions,
// 30 reads of a link to one that had left threw before this: "The actor holds no size".)
import assert from 'node:assert/strict';
import test from 'node:test';
import { UnitKind } from './adapters/recorded/kinds.mjs';
import { unitPoses } from '../dist/units/families.js';
import { Facing } from '../dist/units/facing.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { bringIn } from './adapters/street-units.mjs';

function struckByBomb() {
  const { game, unit: victim } = actorFixture('mafioso-from-right');
  const bomb = bringIn(game, 'bomb').state;

  bomb.seen.facing = Facing.Left;

  Object.assign(victim.state.blow, { anchorShift: 44, strikerAnchorX: 120 });
  victim.takePartner(bomb);

  return { game, victim, bomb };
}

const correction = (victim) => {
  victim.state.horizontalDelta = 0;
  victim.alignPartnerAnchor(unitPoses[UnitKind.Player].poses.Crouch);

  return victim.state.horizontalDelta;
};

test('a partner that has left answers the width it last held', () => {
  const { game, victim, bomb } = struckByBomb();
  const alive = correction(victim);

  game.playfield.units.leave(bomb);
  assert.equal(correction(victim), alive);
});

test('a width noted when it linked answers although it was never read', () => {
  const read = struckByBomb();
  const expected = correction(read.victim);
  const unread = struckByBomb();

  unread.game.playfield.units.leave(unread.bomb);
  assert.equal(correction(unread.victim), expected);
});
