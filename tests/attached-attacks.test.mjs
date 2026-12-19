import assert from 'node:assert/strict';
import test from 'node:test';
import { Facing } from '../dist/units/facing.js';
import { UnitKind } from './adapters/recorded/kinds.mjs';
import { Impact } from '../dist/units/impact.js';
import { startCast } from './adapters/play-stage.mjs';
import { standIn } from './adapters/street-units.mjs';

function attack(kind, move, facing = Facing.Left) {
  const stage = startCast({
    playerX: facing === Facing.Left ? 100 : 204,
    cast: [{ preset: kind, x: 152 }],
  });
  const actor = stage.game.playfield.units.present()[1];

  actor.state.facing = facing;
  actor.beginBehavior({ create: () => actor[move]() });
  const attempts = [];
  const strike = actor.strike;

  actor.strike = (hit, origin) => {
    if (origin) {
      attempts.push([stage.updates, hit.damage, origin.x, origin.groundRow, origin.facing]);
    }

    return strike(hit, origin);
  };

  return { stage, actor, attempts };
}

// The first picture of each blow shows the wind-up. The extension adds reach
// without changing the position of the body or admitting a third unit.
for (const [kind, move, windUp, extended, updates, damage] of [
  ['gorilla', 'swingArms', 'walk-knuckles-down', 'punch-straight', [3, 6], 3],
  ['black-belt', 'diagonalBlast', 'guard-fists-raised', 'punch-upward', [3, 4], 2],
  ['black-belt', 'horizontalBlast', 'guard-fists-raised', 'punch-straight', [3, 4], 1],
]) {
  for (const [side, facing, contact] of [
    ['left', Facing.Left, 128],
    ['right', Facing.Right, 200],
  ]) {
    test(`${move} facing ${side} strikes twice from the fighter's hand`, () => {
      const { stage, actor, attempts } = attack(kind, move, facing);
      const initialHealth = stage.player.health;
      const poses = [];

      for (let frame = 0; frame < 8; frame++) {
        stage.update();
        assert.equal(stage.states.length, 2);
        poses.push(actor.sprite()?.image);

        if (frame === 2) {
          assert.equal(stage.game.playfield.spawn(stage.game.cast.spawns.basketball), 'retry');
        }
      }

      assert.deepEqual(poses.slice(1, 3), [`${kind}/${windUp}`, `${kind}/${extended}`]);

      if (kind === UnitKind.Gorilla) {
        assert.equal(poses[5], 'gorilla/punch-follow-through');
      }

      assert.deepEqual(
        attempts,
        updates.map((update) => [update, damage, contact, 186, facing]),
      );
      assert.equal(stage.player.health, initialHealth - damage);
      assert.equal(stage.player.partner, actor.state);
      assert.equal(stage.player.blow.strikerAnchorX, contact);
    });
  }
}

for (const [kind, move] of [
  ['gorilla', 'swingArms'],
  ['black-belt', 'diagonalBlast'],
]) {
  test(`a basketball in flight stops ${move} from starting`, () => {
    const { stage, actor, attempts } = attack(kind, move);
    const { playfield, cast } = stage.game;

    playfield.spawn(cast.spawns.basketball);
    assert.ok(stage.present(UnitKind.Basketball));
    stage.update(2);
    assert.equal(actor.weapon, undefined);
    assert.deepEqual(attempts, []);
  });
}

test('a gorilla can finish a committed swing after a stagger, unless another gorilla ends it', () => {
  for (const cancel of [false, true]) {
    const { stage, actor, attempts } = attack('gorilla', 'swingArms');

    stage.update(3);
    actor.requestImpact(Impact.Stagger);
    stage.update();

    if (cancel) {
      const other = standIn(stage.game, undefined, UnitKind.Gorilla);

      other.letArmsEnd();
      stage.game.playfield.units.leave(other.state);
    }

    stage.update(5);
    assert.deepEqual(
      attempts.map(([tick]) => tick),
      cancel ? [3] : [3, 6],
    );
    assert.equal(actor.weapon, undefined);
    assert.equal(stage.game.playfield.units.canUseWeapon(), true);
  }
});

test('the banana leaves the gorilla and flies on its own', () => {
  const { stage, actor } = attack('gorilla', 'jumpAttack');

  stage.update(10);
  const banana = stage.first(UnitKind.Banana);
  const start = banana.x;

  stage.update();
  assert.ok(banana.x < start);
  assert.equal(actor.weapon, undefined);
  assert.equal(stage.states.length, 3);
});
