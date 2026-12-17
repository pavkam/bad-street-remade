// A blow's anchor correction reads the width the partner holds. A broadcast links every actor to
// its sender, which can leave (a bomb after its blast): the width is then the last it held, as in the
// original, whose size byte stays in the freed slot. (Over the compare-builds interventions, 30 reads
// of a freed link threw before this: "The actor holds no size".)
import assert from 'node:assert/strict';
import test from 'node:test';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { actorPoses } from '../dist/game/actors/families.js';
import { Facing } from '../dist/game/playfield/motion-rules.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';
import { actorFixture } from './adapters/actor-native-fixture.mjs';

function struckByBomb() {
  const { game } = actorFixture(SpawnPreset.MafiosoFromRight);
  const bomb = game.slots.at(4);

  game.spawner.spawn(bomb, game.cast.spawns[SpawnPreset.Bomb]);
  bomb.seen.facing = Facing.Left;

  const victim = game.actors.get(1);

  Object.assign(victim.state.blow, { anchorShift: 44, strikerAnchorX: 120 });
  victim.takePartner(bomb);

  return { game, victim, bomb };
}

const correction = (victim) => {
  victim.state.horizontalDelta = 0;
  victim.alignPartnerAnchor(actorPoses[ActorKind.Player].poses.Crouch);

  return victim.state.horizontalDelta;
};

test('a partner that has left answers the width it last held', () => {
  const { game, victim, bomb } = struckByBomb();
  const alive = correction(victim);

  game.slots.free(bomb);
  assert.equal(correction(victim), alive);
});

test('a width noted when it linked answers although it was never read', () => {
  const read = struckByBomb();
  const expected = correction(read.victim);
  const unread = struckByBomb();

  unread.game.slots.free(unread.bomb);
  assert.equal(correction(unread.victim), expected);
});
