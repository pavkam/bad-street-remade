import { broadcast, strike } from '../dist/playfield/combat.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { hit } from '../dist/units/hit.js';
import { Impact } from '../dist/units/impact.js';
import { advanceAnimation } from '../dist/units/action-cycle.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { Facing } from '../dist/units/facing.js';
import { playerUnit } from '../dist/units/player.js';
import { enemyUnit } from '../dist/units/enemies/enemy.js';
import { standingOf } from '../dist/units/unit-size.js';
import { Interruption } from '../dist/units/state.js';
import { HoldState } from '../dist/units/hold.js';
import { baseUnit } from '../dist/units/unit.js';
import { UnitBeat } from '../dist/units/unit-script.js';

// A unit knows the game only by the interfaces of src/units/index.ts, so it plays in a world a test
// makes: no game, no street, no playfield.

const REACH = 40;
const PUSH = hit(Impact.Knockdown, { height: 40, near: 0, far: REACH });

/** An enemy that waits for the player to come within reach, strikes him, shakes the picture and leaves. */
const guardUnit = (game, state) => {
  const base = enemyUnit(game, state);
  const actor = Object.assign(base, {
    *begin() {
      while (actor.horizontalPlayerDistance() >= actor.game.play.enemyReach) {
        yield UnitBeat.Pause;
      }

      actor.strike(PUSH);
      actor.game.camera.requestShake();
      yield actor.remove();
    },
  });

  return actor;
};

/** What a unit's state holds, as far as a guard and the cycle of an update read it. */
function stateAt(projectedX) {
  return {
    x: projectedX,
    health: 1,
    standing: standingOf('ordinary'),
    actionMode: Interruption.ByAnything,
    actionLockTicks: 0,
    shownFrame: { framesLeft: 0, justStarted: false },
    timeout: { stepsLeft: undefined, passed: false },
    blow: {},
    seen: {
      projectedX,
      groundRow: 128,
      facing: Facing.Right,
      pose: { anchor: 0, hurt: { near: 0, far: 10, floor: 0, ceiling: 60 } },
    },
  };
}

test('a unit plays in a world a test makes, without a game or a street', () => {
  const happened = [];
  const player = stateAt(100);
  const guarding = stateAt(100 + REACH);
  const called = (state) => (state === guarding ? 'the guard' : 'the player');
  const target = playerUnit(
    {
      play: { player },
    },
    player,
  );
  const guard = guardUnit(
    {
      play: {
        enemyReach: REACH,
        player,
        strike(attacker, hit) {
          happened.push(`${called(attacker.state)} strikes`);

          return strike({ player, inPlay: () => [target] }, attacker, hit);
        },
        unitOf: () => target,
        leave: (left) => happened.push(`${called(left)} leaves the street`),
      },
      camera: { requestShake: () => happened.push('shake') },
    },
    guarding,
  );

  guard.state.seen.facing = Facing.Left;
  guard.initializeBehavior(SpawnBehavior.Default);
  advanceAnimation(guard);
  assert.deepEqual(happened, [], 'the player stands just out of reach');

  player.seen.projectedX += 1;
  advanceAnimation(guard);
  assert.deepEqual(happened, ['the guard strikes', 'shake', 'the guard leaves the street']);
  assert.equal(player.blow.by, PUSH);
  assert.equal(player.blow.strikerAnchorX, 100 + REACH);
  assert.equal(guard.removed, true);
});

test('a strike delivers the hit unchanged to the first eligible target before linking it', () => {
  const offeredHit = PUSH;
  const units = [];
  const target = baseUnit({}, stateAt(120));
  const attacker = baseUnit(
    { play: { strike: (from, hit) => strike({ inPlay: () => units }, from, hit) } },
    stateAt(100),
  );
  const ally = {};
  const guarded = { acceptsHit: () => false };
  const distant = { state: stateAt(180), acceptsHit: () => true };
  let received = 0;

  attacker.canStrike = (other) => other !== ally;
  target.acceptsHit = (offered) => offered === offeredHit;
  target.receiveHit = (from, offered) => {
    assert.equal(from, attacker);
    assert.equal(offered, offeredHit);
    assert.equal(target.state.partner, undefined);
    received++;
  };

  units.push(attacker, ally, guarded, distant);
  assert.equal(attacker.strike(offeredHit), false);
  units.push(target, { acceptsHit: () => assert.fail('The strike already landed') });
  assert.equal(attacker.strike(offeredHit), true);
  assert.equal(received, 1);
  assert.equal(attacker.state.target, target.state);
  assert.equal(target.state.partner, attacker.state);
  assert.equal(attacker.state.holdState, HoldState.Selected);
});

test('a broadcast reaches only other listeners and preserves their order', () => {
  const heard = [];
  const listener = (name) => ({
    hearsSignal: (signal, from) => signal === 'alarm' && from === sender,
    receiveSignal: (from, signal) => heard.push([name, from, signal]),
  });
  const units = [];
  const sender = baseUnit(
    { play: { broadcast: (from, signal) => broadcast({ inPlay: () => units }, from, signal) } },
    {},
  );

  units.push(listener('first'), sender, { hearsSignal: () => false }, listener('last'));
  sender.broadcast('quiet');
  assert.deepEqual(heard, []);
  sender.broadcast('alarm');
  assert.deepEqual(heard, [
    ['first', sender, 'alarm'],
    ['last', sender, 'alarm'],
  ]);
  assert.equal(sender.state.holdState, HoldState.Active);
});

test('an area hit checks both actors, reaches victims in order and leaves the attacker free', () => {
  const pulse = hit('shock', { height: 40, near: 0, far: 60, targets: 'all' });
  const units = [];
  const source = stateAt(100);
  const field = { player: source, inPlay: () => units };
  const attacker = baseUnit(
    { play: { strike: (from, move) => strike(field, from, move) } },
    source,
  );
  const received = [];
  const victim = (x) => {
    const target = baseUnit({}, stateAt(x));

    return Object.assign(target, {
      acceptsHit: (move, from) => from === attacker && move === pulse && x !== 120,
      receiveHit: () => received.push(x),
    });
  };

  const first = victim(110);
  const second = victim(140);

  attacker.canStrike = (target, move) => move === pulse && target.state.x !== 130;
  units.push(attacker, first, victim(120), victim(130), second, victim(190));
  source.holdState = HoldState.Idle;
  assert.equal(attacker.strike(PUSH), false);
  assert.equal(attacker.strike(pulse), true);
  assert.deepEqual(received, [110, 140]);
  assert.equal(first.state.partner, source);
  assert.equal(second.state.partner, source);
  assert.equal(source.target, undefined);
  assert.equal(source.holdState, HoldState.Idle);
  assert.equal(field.opponent, first.state);
  assert.throws(() => hit('shock', { height: 40, near: 0, far: 60, targets: 'some' }), /targets/);
});
