import { reaches } from '../dist/playfield/combat.js';
import { useMode } from './adapters/session-probe.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { UnitSignal } from '../dist/units/signal.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { UNPLAYED_KNOCKDOWN } from './adapters/shipped-hits.mjs';
import { game as createGame } from '../dist/game/game.js';
import { character } from '../dist/units/character.js';
import { UnitKind } from './adapters/recorded/kinds.mjs';
import { Facing } from '../dist/units/facing.js';
import { bringIn, emptyStreet, firstOf } from './adapters/street-units.mjs';

// The scalper counts its encounters with the player in the value that says whom it is linked to (the
// original held both in one byte). Any link written into a scalper therefore also changes its count: a
// link to anyone but the player reads as "has had an encounter", a link to the player clears it. Who
// the other is and when it came in make no difference. These scenarios drive each writer of
// the link (a blast broadcast, a jump broadcast, a strike, a spawn, a fresh initialization) and the
// counter itself, and observe only what the scalper does with it (forgetEncounter's answer) and
// which actor it faces. They were recorded on the code that kept the one byte, and hold unchanged
// for the code that keeps a link and a count apart.

/**
 * Puts `target` in front of `striker` where `hit` lands: level with the blow in the middle of the hurt
 * box of the pose the target is seen in (its own, from the moment it comes in), and as near ahead as the
 * blow reaches.
 */
function standInReach(target, striker, hit) {
  const { projectedX, groundRow, facing } = striker.state.seen;
  const { seen } = target.state;
  const { floor, ceiling } = seen.pose.hurt;

  seen.groundRow = groundRow - hit.top + Math.floor((floor + ceiling) / 2);

  for (let ahead = 0; ahead < FARTHEST_STRIKE; ahead++) {
    seen.projectedX = projectedX + (facing === Facing.Right ? ahead : -ahead);

    if (reaches(striker.state.seen, target.state.seen, hit)) {
      return;
    }
  }

  assert.fail('the blow reaches nowhere in front of the striker');
}

/** No blow reaches further ahead than this, in world units. */
const FARTHEST_STRIKE = 256;

/** A player, a scalper and a bomb, which comes in after the scalper or (`bombFirst`) before it. */
function world({ bombFirst = false, near = false } = {}) {
  const game = createGame({ randomInteger: () => 0 });

  useMode(game, 1);
  game.session.turn = 'first';
  game.session.active.streetIndex = 0;
  emptyStreet(game);
  const player = bringIn(game, 'player');
  const early = bombFirst ? bringIn(game, 'bomb') : undefined;
  const scalper = bringIn(game, 'scalper');
  const bomb = early ?? bringIn(game, 'bomb');

  // Facing is compared after both positions are measured from page column 195, so the player, the
  // scalper and the bomb sit on one side of it: the scalper faces left to the player, right to the bomb.
  player.state.seen.projectedX = near ? 280 : 200;
  scalper.state.seen.projectedX = 300;
  bomb.state.seen.projectedX = 380;

  const services = { redrawLives() {} };

  for (const unit of [player, scalper, bomb]) {
    unit.beforeFrame(services);
  }

  return { game, scalper, player, bomb };
}

/** The way the scalper turns when it faces its partner: left of it, or right. */
function facingLinked(scalper) {
  scalper.face('partner');

  return scalper.state.facing === Facing.Left ? 'left' : 'right';
}

const count = (scalper, times) =>
  Array.from({ length: times }, () => scalper.playerEncounterTriggered());

const SCENARIOS = {
  'a new scalper has had no encounter': ({ scalper }) => [scalper.forgetEncounter()],

  'a near player is counted once and the count is cleared when read': ({ scalper }) => [
    ...count(scalper, 1),
    scalper.forgetEncounter(),
    scalper.forgetEncounter(),
  ],

  'a blast broadcast from a bomb links the scalper to the bomb and counts as an encounter': ({
    scalper,
    bomb,
  }) => {
    const before = facingLinked(scalper);

    bomb.broadcast(UnitSignal.Blast);

    return [
      before,
      facingLinked(scalper),
      scalper.forgetEncounter(),
      facingLinked(scalper),
      scalper.forgetEncounter(),
    ];
  },

  'a blast from a bomb that came in before the scalper counts the same': ({ scalper, bomb }) => {
    bomb.broadcast(UnitSignal.Blast);

    return [scalper.forgetEncounter(), scalper.forgetEncounter()];
  },

  'a jump broadcast from the player clears a count': ({ scalper, player }) => {
    const counted = count(scalper, 1);

    player.broadcast(UnitSignal.Jump);

    return [...counted, scalper.forgetEncounter()];
  },

  'a count after a blast broadcast is still an encounter': ({ scalper, bomb }) => {
    bomb.broadcast(UnitSignal.Blast);

    return [...count(scalper, 1), scalper.forgetEncounter(), scalper.forgetEncounter()];
  },

  'a later broadcast from the player clears the count the blast left': ({
    scalper,
    bomb,
    player,
  }) => {
    bomb.broadcast(UnitSignal.Blast);
    player.broadcast(UnitSignal.ThrowRelease);

    return [scalper.forgetEncounter()];
  },

  'a strike from the player links the scalper to the player and clears a count': ({
    scalper,
    player,
  }) => {
    const counted = count(scalper, 1);

    // The strike's reach is not under test, only what a strike writes into the struck actor: the
    // scalper stands where the player's blow lands.
    standInReach(scalper, player, UNPLAYED_KNOCKDOWN);
    const struck = player.strike(UNPLAYED_KNOCKDOWN);

    return [...counted, struck, scalper.forgetEncounter()];
  },

  'a scalper spawned by a bomb is linked to it and starts with an encounter': ({
    bomb,
    game,
    scalper,
  }) => {
    scalper.remove();
    // A bomb throws nothing in the game: the link is what is under test, so it borrows the verb.
    character(bomb.game, bomb.state).launch({
      kind: 'scalper',
      behavior: SpawnBehavior.Default,
      xOffset: 0,
      yOffset: 0,
      inheritFacing: false,
    });
    const created = firstOf(game, UnitKind.Scalper);

    return [created.forgetEncounter(), created.forgetEncounter()];
  },

  'initializing a scalper links it to the player and drops any count': ({ game, scalper }) => {
    const counted = count(scalper, 1);

    scalper.remove();

    return [...counted, bringIn(game, 'scalper').forgetEncounter()];
  },
};

// Recorded on the code that kept link and count in one byte.
const RECORDED = {
  'a new scalper has had no encounter': [false],
  'a near player is counted once and the count is cleared when read': [true, true, false],
  'a blast broadcast from a bomb links the scalper to the bomb and counts as an encounter': [
    'left',
    'right',
    true,
    'left',
    false,
  ],
  'a blast from a bomb that came in before the scalper counts the same': [true, false],
  'a jump broadcast from the player clears a count': [true, false],
  'a count after a blast broadcast is still an encounter': [true, true, false],
  'a later broadcast from the player clears the count the blast left': [false],
  'a strike from the player links the scalper to the player and clears a count': [
    true,
    true,
    false,
  ],
  'a scalper spawned by a bomb is linked to it and starts with an encounter': [true, false],
  'initializing a scalper links it to the player and drops any count': [true, false],
};

for (const [name, run] of Object.entries(SCENARIOS)) {
  test(`scalper link: ${name}`, () => {
    const options = name.includes('before the scalper') ? { bombFirst: true } : { near: true };

    assert.deepEqual(run(world(options)), RECORDED[name], name);
  });
}
