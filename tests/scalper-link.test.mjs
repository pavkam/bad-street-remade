import { sourceOf } from './adapters/buttons.mjs';
import { projectedFromPixels } from './adapters/recorded/projected.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { ActorSignal, SpawnBehavior } from '../dist/game/actors/action.js';
import { InteractionId } from '../dist/game/actors/interactions.js';
import { GameComponents } from '../dist/game/components.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { Facing } from '../dist/game/entities/motion-rules.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';

// The scalper counts its encounters with the player in the same byte every actor uses for the slot
// it is linked to (the original has one field). Any link written into a scalper therefore also
// changes its count: a link to a slot above 0 reads as "has had an encounter", a link to slot 0
// clears it, and a count that wraps the byte reads as none. These scenarios drive each writer of
// the link (a blast broadcast, a jump broadcast, a strike, a spawn, a fresh initialization) and the
// counter itself, and observe only what the scalper does with it (clearLinkCount's answer) and
// which actor it faces. They were recorded on the code that kept the one byte, and hold unchanged
// for the code that keeps a link and a count apart.

function world({ scalperAt = 1, bombAt = 4, near = false } = {}) {
  const game = new GameComponents(() => 0);

  game.session.mode = { kind: 'players', count: 1 };
  game.session.activePlayerOrdinal = 1;
  game.session.active.streetId = 1;
  game.scenes.resetStageAttackProgress();
  game.entityAssets.resetEntityPool();
  game.session.initializeEntityHeightLanes();
  const spawn = (slot, preset) => game.entityAssets.initializeEntityFromDescriptor(slot, preset);

  spawn(0, SpawnPreset.Player);
  spawn(scalperAt, SpawnPreset.Scalper);

  if (bombAt !== undefined) {
    spawn(bombAt, SpawnPreset.Bomb);
  }

  const items = game.entities.items;

  // Facing is compared after both positions are measured from page column 195, so the player, the
  // scalper and the bomb sit on one side of it: the scalper faces left to the player, right to the bomb.
  items[0].projectedX = projectedFromPixels(near ? 140 : 100);
  items[scalperAt].projectedX = projectedFromPixels(150);

  if (bombAt !== undefined) {
    items[bombAt].projectedX = projectedFromPixels(190);
  }

  const services = game.actionFrames.createEntityActionServices({
    controls: sourceOf(0),
    redrawLives() {},
  });

  for (const slot of [0, scalperAt, bombAt].filter((value) => value !== undefined)) {
    game.actors.get(slot).servicesValue = services;
  }

  return {
    game,
    scalper: game.actors.get(scalperAt),
    player: game.actors.get(0),
    bomb: game.actors.get(bombAt),
  };
}

/** The way the scalper turns when it faces its linked actor: left of it, or right. */
function facingLinked(scalper) {
  scalper.face('linked');

  return scalper.state.facing === Facing.Left ? 'left' : 'right';
}

const count = (scalper, times) =>
  Array.from({ length: times }, () => scalper.playerEncounterTriggered());

const SCENARIOS = {
  'a new scalper has had no encounter': ({ scalper }) => [scalper.clearLinkCount()],

  'a near player is counted once and the count is cleared when read': ({ scalper }) => [
    ...count(scalper, 1),
    scalper.clearLinkCount(),
    scalper.clearLinkCount(),
  ],

  'a blast broadcast from a bomb in slot 4 links the scalper to the bomb and counts as an encounter':
    ({ scalper, bomb }) => {
      const before = facingLinked(scalper);

      bomb.broadcast(ActorSignal.Blast);

      return [
        before,
        facingLinked(scalper),
        scalper.clearLinkCount(),
        facingLinked(scalper),
        scalper.clearLinkCount(),
      ];
    },

  'a blast from a bomb in slot 2 counts the same': ({ scalper, bomb }) => {
    bomb.broadcast(ActorSignal.Blast);

    return [scalper.clearLinkCount(), scalper.clearLinkCount()];
  },

  'a jump broadcast from the player clears a count': ({ scalper, player }) => {
    const counted = count(scalper, 1);

    player.broadcast(ActorSignal.Jump);

    return [...counted, scalper.clearLinkCount()];
  },

  'a count after a blast broadcast is still an encounter': ({ scalper, bomb }) => {
    bomb.broadcast(ActorSignal.Blast);

    return [...count(scalper, 1), scalper.clearLinkCount(), scalper.clearLinkCount()];
  },

  'a later broadcast from the player clears the count the blast left': ({
    scalper,
    bomb,
    player,
  }) => {
    bomb.broadcast(ActorSignal.Blast);
    player.broadcast(ActorSignal.ThrowRelease);

    return [scalper.clearLinkCount()];
  },

  'a strike from the player links the scalper to slot 0 and clears a count': ({
    game,
    scalper,
    player,
  }) => {
    const counted = count(scalper, 1);

    // The strike's reach is not under test, only what a strike writes into the struck actor.
    game.geometry.findEntityForInteraction = () => ({ found: true, slot: 1 });
    const struck = player.strike({ definition: InteractionId.Knockdown, anchor: null });

    return [...counted, struck, scalper.clearLinkCount()];
  },

  'a strike written by an actor in slot 4 links the scalper to it and counts as an encounter': ({
    game,
    scalper,
    bomb,
  }) => {
    game.geometry.findEntityForInteraction = () => ({ found: true, slot: 1 });
    const struck = bomb.strike({ definition: InteractionId.Knockdown, anchor: null });

    return [struck, scalper.clearLinkCount(), scalper.clearLinkCount()];
  },

  'a scalper spawned by a bomb is linked to it and starts with an encounter': ({
    bomb,
    game,
    scalper,
  }) => {
    scalper.remove();
    bomb.launch({
      preset: SpawnPreset.Scalper,
      behavior: SpawnBehavior.Default,
      xOffset: 0,
      yOffset: 0,
      inheritFacing: false,
    });
    const created = game.actors.get(
      game.entities.items.findIndex(({ role }) => role === EntityKind.Scalper),
    );

    return [created.clearLinkCount(), created.clearLinkCount()];
  },

  'initializing a scalper links it to the player and drops any count': ({ game, scalper }) => {
    const counted = count(scalper, 1);

    scalper.remove();
    game.entityAssets.initializeEntityFromDescriptor(1, SpawnPreset.Scalper);

    return [...counted, game.actors.get(1).clearLinkCount()];
  },

  'the count is a byte: 255 counts are an encounter, 256 wrap to none': ({ scalper }) => {
    count(scalper, 255);
    const first = scalper.clearLinkCount();

    count(scalper, 256);

    return [first, scalper.clearLinkCount()];
  },

  'a count that starts from a blast link wraps from that slot': ({ scalper, bomb }) => {
    bomb.broadcast(ActorSignal.Blast);
    count(scalper, 251);
    const first = scalper.clearLinkCount();

    bomb.broadcast(ActorSignal.Blast);
    count(scalper, 252);

    return [first, scalper.clearLinkCount()];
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
  'a strike written by an actor in slot 4 links the scalper to it and counts as an encounter': [
    true,
    true,
    false,
  ],
  'a scalper spawned by a bomb is linked to it and starts with an encounter': [true, false],
  'initializing a scalper links it to the player and drops any count': [true, false],
  'the count is a byte: 255 counts are an encounter, 256 wrap to none': [true, false],
  'a count that starts from a blast link wraps from that slot': [true, false],
};

for (const [name, run] of Object.entries(SCENARIOS)) {
  test(`scalper link: ${name}`, () => {
    const options = name.includes('slot 2') ? { bombAt: 2 } : { near: true };

    assert.deepEqual(run(world(options)), RECORDED[name], name);
  });
}
