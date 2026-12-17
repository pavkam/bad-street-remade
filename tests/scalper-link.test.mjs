import { useMode } from './adapters/session-probe.mjs';
import { projectedFromPixels } from './adapters/recorded/projected.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { UnitSignal } from '../dist/combat/signal.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { InteractionId } from '../dist/combat/hits.js';
import { Game } from '../dist/game/game.js';
import { Character } from '../dist/units/character.js';
import { UnitKind } from '../dist/units/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';
import { Facing } from '../dist/units/facing.js';

// The scalper counts its encounters with the player in the same byte every actor uses for the slot
// it is linked to (the original has one field). Any link written into a scalper therefore also
// changes its count: a link to a slot above 0 reads as "has had an encounter", a link to slot 0
// clears it. These scenarios drive each writer of
// the link (a blast broadcast, a jump broadcast, a strike, a spawn, a fresh initialization) and the
// counter itself, and observe only what the scalper does with it (forgetEncounter's answer) and
// which actor it faces. They were recorded on the code that kept the one byte, and hold unchanged
// for the code that keeps a link and a count apart.

/** Puts the entity of `slot` in front of `striker`, within the reach of any blow it strikes. */
function standInFront(game, slot, striker) {
  const { projectedX, groundRow, facing } = striker.state.seen;
  const ahead = facing === Facing.Right ? STRIKE_DISTANCE : -STRIKE_DISTANCE;

  Object.assign(game.slots.at(slot).seen, { projectedX: projectedX + ahead, groundRow });
}

const STRIKE_DISTANCE = 60;

function world({ scalperAt = 1, bombAt = 4, near = false } = {}) {
  const game = new Game({ randomInteger: () => 0 });

  useMode(game, 1);
  game.session.turn = 'first';
  game.session.active.streetId = 1;
  game.playfield.spawner.clearSlots();
  const spawn = (slot, preset) =>
    game.playfield.spawner.spawn(game.slots.at(slot), game.cast.spawns[preset]);

  spawn(0, SpawnPreset.Player);
  spawn(scalperAt, SpawnPreset.Scalper);

  if (bombAt !== undefined) {
    spawn(bombAt, SpawnPreset.Bomb);
  }

  const items = game.slots.items;

  // Facing is compared after both positions are measured from page column 195, so the player, the
  // scalper and the bomb sit on one side of it: the scalper faces left to the player, right to the bomb.
  items[0].seen.projectedX = projectedFromPixels(near ? 140 : 100);
  items[scalperAt].seen.projectedX = projectedFromPixels(150);

  if (bombAt !== undefined) {
    items[bombAt].seen.projectedX = projectedFromPixels(190);
  }

  const services = game.playfield.createServices({
    redrawLives() {},
  });

  for (const slot of [0, scalperAt, bombAt].filter((value) => value !== undefined)) {
    game.units.get(slot).servicesValue = services;
  }

  return {
    game,
    scalper: game.units.get(scalperAt),
    player: game.units.get(0),
    bomb: game.units.get(bombAt),
  };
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

  'a blast broadcast from a bomb in slot 4 links the scalper to the bomb and counts as an encounter':
    ({ scalper, bomb }) => {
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

  'a blast from a bomb in slot 2 counts the same': ({ scalper, bomb }) => {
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

  'a strike from the player links the scalper to slot 0 and clears a count': ({
    game,
    scalper,
    player,
  }) => {
    const counted = count(scalper, 1);

    // The strike's reach is not under test, only what a strike writes into the struck actor: the
    // scalper stands where the player's blow lands.
    standInFront(game, 1, player);
    const struck = player.strike({ definition: InteractionId.Knockdown, contactAhead: null });

    return [...counted, struck, scalper.forgetEncounter()];
  },

  'a scalper spawned by a bomb is linked to it and starts with an encounter': ({
    bomb,
    game,
    scalper,
  }) => {
    scalper.remove();
    // A bomb throws nothing in the game: the link is what is under test, so it borrows the verb.
    Character.prototype.launch.call(bomb, {
      kind: SpawnPreset.Scalper,
      behavior: SpawnBehavior.Default,
      xOffset: 0,
      yOffset: 0,
      inheritFacing: false,
    });
    const created = game.units.get(
      game.slots.items.findIndex(({ role }) => role === UnitKind.Scalper),
    );

    return [created.forgetEncounter(), created.forgetEncounter()];
  },

  'initializing a scalper links it to the player and drops any count': ({ game, scalper }) => {
    const counted = count(scalper, 1);

    scalper.remove();
    game.playfield.spawner.spawn(game.slots.at(1), game.cast.spawns[SpawnPreset.Scalper]);

    return [...counted, game.units.get(1).forgetEncounter()];
  },
};

// Recorded on the code that kept link and count in one byte.
const RECORDED = {
  'a new scalper has had no encounter': [false],
  'a near player is counted once and the count is cleared when read': [true, true, false],
  'a blast broadcast from a bomb in slot 4 links the scalper to the bomb and counts as an encounter':
    ['left', 'right', true, 'left', false],
  'a blast from a bomb in slot 2 counts the same': [true, false],
  'a jump broadcast from the player clears a count': [true, false],
  'a count after a blast broadcast is still an encounter': [true, true, false],
  'a later broadcast from the player clears the count the blast left': [false],
  'a strike from the player links the scalper to slot 0 and clears a count': [true, true, false],
  'a scalper spawned by a bomb is linked to it and starts with an encounter': [true, false],
  'initializing a scalper links it to the player and drops any count': [true, false],
};

for (const [name, run] of Object.entries(SCENARIOS)) {
  test(`scalper link: ${name}`, () => {
    const options = name.includes('slot 2') ? { bombAt: 2 } : { near: true };

    assert.deepEqual(run(world(options)), RECORDED[name], name);
  });
}
