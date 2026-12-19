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

// Shorty counts its encounters with the player in the value that says whom it is linked to (the
// original held both in one byte). Any link written into Shorty therefore also changes its count: a
// link to anyone but the player reads as "has had an encounter", a link to the player clears it. Who
// the other is and when it came in make no difference. These scenarios drive each writer of
// the link (a blast broadcast, a jump broadcast, a strike, a spawn, a fresh initialization) and the
// counter itself, and observe only what Shorty does with it (forgetEncounter's answer) and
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

/** A player, Shorty and a bomb, which comes in after Shorty or (`bombFirst`) before it. */
function world({ bombFirst = false, near = false } = {}) {
  const game = createGame({ randomInteger: () => 0 });

  useMode(game, 1);
  game.session.turn = 'first';
  game.session.active.streetIndex = 0;
  emptyStreet(game);
  const player = bringIn(game, 'player');
  const early = bombFirst ? bringIn(game, 'bomb') : undefined;
  const shorty = bringIn(game, 'shorty');
  const bomb = early ?? bringIn(game, 'bomb');

  // Facing is compared after both positions are measured from page column 195, so the player, the
  // shorty and the bomb sit on one side of it: Shorty faces left to the player, right to the bomb.
  player.state.seen.projectedX = near ? 280 : 200;
  shorty.state.seen.projectedX = 300;
  bomb.state.seen.projectedX = 380;

  for (const unit of [player, shorty, bomb]) {
    unit.beforeFrame();
  }

  return { game, shorty, player, bomb };
}

/** The way Shorty turns when it faces its partner: left of it, or right. */
function facingLinked(shorty) {
  shorty.face('partner');

  return shorty.state.facing === Facing.Left ? 'left' : 'right';
}

const count = (shorty, times) =>
  Array.from({ length: times }, () => shorty.playerEncounterTriggered());

const SCENARIOS = {
  'a new shorty has had no encounter': ({ shorty }) => [shorty.forgetEncounter()],

  'a near player is counted once and the count is cleared when read': ({ shorty }) => [
    ...count(shorty, 1),
    shorty.forgetEncounter(),
    shorty.forgetEncounter(),
  ],

  'a blast broadcast from a bomb links Shorty to the bomb and counts as an encounter': ({
    shorty,
    bomb,
  }) => {
    const before = facingLinked(shorty);

    bomb.broadcast(UnitSignal.Blast);

    return [
      before,
      facingLinked(shorty),
      shorty.forgetEncounter(),
      facingLinked(shorty),
      shorty.forgetEncounter(),
    ];
  },

  'a blast from a bomb that came in before Shorty counts the same': ({ shorty, bomb }) => {
    bomb.broadcast(UnitSignal.Blast);

    return [shorty.forgetEncounter(), shorty.forgetEncounter()];
  },

  'a jump broadcast from the player clears a count': ({ shorty, player }) => {
    const counted = count(shorty, 1);

    player.broadcast(UnitSignal.Jump);

    return [...counted, shorty.forgetEncounter()];
  },

  'a count after a blast broadcast is still an encounter': ({ shorty, bomb }) => {
    bomb.broadcast(UnitSignal.Blast);

    return [...count(shorty, 1), shorty.forgetEncounter(), shorty.forgetEncounter()];
  },

  'a later broadcast from the player clears the count the blast left': ({
    shorty,
    bomb,
    player,
  }) => {
    bomb.broadcast(UnitSignal.Blast);
    player.broadcast(UnitSignal.ThrowRelease);

    return [shorty.forgetEncounter()];
  },

  'a strike from the player links Shorty to the player and clears a count': ({
    shorty,
    player,
  }) => {
    const counted = count(shorty, 1);

    // The strike's reach is not under test, only what a strike writes into the struck actor: the
    // shorty stands where the player's blow lands.
    standInReach(shorty, player, UNPLAYED_KNOCKDOWN);
    const struck = player.strike(UNPLAYED_KNOCKDOWN);

    return [...counted, struck, shorty.forgetEncounter()];
  },

  'Shorty spawned by a bomb is linked to it and starts with an encounter': ({
    bomb,
    game,
    shorty,
  }) => {
    shorty.remove();
    // A bomb throws nothing in the game: the link is what is under test, so it borrows the verb.
    character(bomb.game, bomb.state).launch({
      kind: 'shorty',
      behavior: SpawnBehavior.Default,
      xOffset: 0,
      yOffset: 0,
      inheritFacing: false,
    });
    const created = firstOf(game, UnitKind.Shorty);

    return [created.forgetEncounter(), created.forgetEncounter()];
  },

  'initializing Shorty links it to the player and drops any count': ({ game, shorty }) => {
    const counted = count(shorty, 1);

    shorty.remove();

    return [...counted, bringIn(game, 'shorty').forgetEncounter()];
  },
};

// Recorded on the code that kept link and count in one byte.
const RECORDED = {
  'a new shorty has had no encounter': [false],
  'a near player is counted once and the count is cleared when read': [true, true, false],
  'a blast broadcast from a bomb links Shorty to the bomb and counts as an encounter': [
    'left',
    'right',
    true,
    'left',
    false,
  ],
  'a blast from a bomb that came in before Shorty counts the same': [true, false],
  'a jump broadcast from the player clears a count': [true, false],
  'a count after a blast broadcast is still an encounter': [true, true, false],
  'a later broadcast from the player clears the count the blast left': [false],
  'a strike from the player links Shorty to the player and clears a count': [true, true, false],
  'Shorty spawned by a bomb is linked to it and starts with an encounter': [true, false],
  'initializing Shorty links it to the player and drops any count': [true, false],
};

for (const [name, run] of Object.entries(SCENARIOS)) {
  test(`shorty link: ${name}`, () => {
    const options = name.includes('before Shorty') ? { bombFirst: true } : { near: true };

    assert.deepEqual(run(world(options)), RECORDED[name], name);
  });
}
