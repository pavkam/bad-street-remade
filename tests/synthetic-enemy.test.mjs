import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/game/actors/action.js';
import { ACTOR_CLASSES } from '../dist/game/actors/registry.js';
import { CombatantActor } from '../dist/game/actors/combatant.js';
import { GameComponents } from '../dist/game/components.js';
import { GAME_DEFINITIONS } from '../dist/data/definitions.js';
import { MAFIOSO_MOVES } from '../dist/data/actor-animations/mafioso.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { EntityRole } from '../dist/game/entities/entity-slots.js';
import { Facing } from '../dist/game/entities/motion-rules.js';

// Proves a new enemy can be authored from a sprite set, moves, a hit and one behaviour class,
// and spawned by a scenario, without editing the engine, renderer or pool: every piece is
// registered through the definitions and the actor class list a game is constructed with.
const BRAWLER_KIND = Object.keys(EntityKind).length;
const BRAWLER_PRESET = Object.keys(SpawnPreset).length / 2;
const BRAWLER_HIT = GAME_DEFINITIONS.interactions.length;
const MAFIOSO = GAME_DEFINITIONS.roles[EntityKind.Mafioso];

/** Walks left on the mafioso's poses until the player is in reach, then strikes once and stops. */
class BrawlerActor extends CombatantActor {
  initialBehavior() {
    return this.select(this.approach.bind(this), 'spawn:default');
  }

  *approach() {
    this.face('linked');
    this.react('interruptible', () => this.horizontalPlayerDistance() < 22, {
      name: 'strike',
      create: () => this.strike(),
    });

    for (;;) {
      for (const frame of MAFIOSO_MOVES.mafiosoWalk.stride) {
        yield this.presentFrame(frame);
      }
    }
  }

  *strike() {
    yield this.presentFrame(MAFIOSO_MOVES.mafiosoWalk.stride[1]);
    this.interact({ definition: BRAWLER_HIT });
    yield this.presentFrame(MAFIOSO_MOVES.mafiosoWalk.stride[2]);
    yield this.remove();
  }
}

const definitions = {
  ...GAME_DEFINITIONS,
  // Same sprites, artwork lanes and geometry as the mafioso.
  roles: [...GAME_DEFINITIONS.roles, { ...MAFIOSO }],
  spawns: {
    ...GAME_DEFINITIONS.spawns,
    [BRAWLER_PRESET]: {
      role: BRAWLER_KIND,
      health: 2,
      entry: { sceneX: 380, facing: Facing.Left },
    },
  },
  interactions: [
    ...GAME_DEFINITIONS.interactions,
    { height: -20 & 255, near: 12, far: 25, action: Impact.Combination, damage: 1 },
  ],
};

function scenario() {
  const game = new GameComponents(definitions, () => 0, {
    actorClasses: { ...ACTOR_CLASSES, [BRAWLER_KIND]: BrawlerActor },
  });

  game.session.mode = { kind: 'players', count: 1 };
  game.session.activePlayerOrdinal = 1;
  game.session.active.streetId = 1;
  game.scenes.resetStageAttackProgress();
  game.entityAssets.resetEntityPool();
  game.session.initializeEntityHeightLanes();
  assert.ok(game.entityAssets.initializeEntityFromDescriptor(0, SpawnPreset.Player).initialized);
  const spawned = game.entityAssets.initializeEntityFromDescriptor(1, BRAWLER_PRESET);

  assert.ok(spawned.initialized);
  game.entities.items[0].x = 100;
  game.entities.items[1].x = 300;
  const services = game.actionFrames.createEntityActionServices({
    controls: { readHeldButtons: () => 0 },
    redrawLives() {},
  });

  return { game, services };
}

test('a brawler authored from poses, moves, a hit and one class walks, strikes and leaves', () => {
  const { game, services } = scenario();
  const brawler = game.entities.items[1];

  assert.equal(brawler.role, BRAWLER_KIND);
  assert.ok(game.actors.get(1) instanceof BrawlerActor);
  assert.equal(brawler.assetVariant, MAFIOSO.assetVariant);

  const startX = brawler.x;
  let walked = startX;
  const struck = [];

  for (let tick = 0; tick < 60; tick++) {
    game.actors.prepareActions();
    game.actionFrames.advanceEntityActionFrames(services);
    game.entities.framesPending = 1;
    game.renderPreparation.prepareEntitiesForRendering();
    game.frames.updateEntitySpriteFrames();
    walked = Math.min(walked, game.entities.items[1].x);

    if (game.entities.items[0].interactionDescriptor === BRAWLER_HIT) {
      struck.push(tick);
    }
  }

  assert.ok(walked < startX, 'the brawler walked towards the player');
  assert.ok(struck.length > 0, "the brawler's hit reached the player");
  assert.ok(game.entities.items[0].health < 10, 'the hit cost the player health');
  assert.equal(game.entities.items[1].role, EntityRole.Unused, 'the brawler left the scene');
});

test('the brawler is drawn from the mafioso sprite set', () => {
  const { game, services } = scenario();

  game.actionFrames.advanceEntityActionFrames(services);
  game.frames.updateEntitySpriteFrames();
  const brawler = game.entities.items[1];
  const mafioso = definitions.roles[EntityKind.Mafioso];

  assert.equal(brawler.renderedFrame, mafioso.firstFrame + brawler.frameSelector);
});

test('registering the brawler leaves the shipped definitions and classes untouched', () => {
  assert.equal(GAME_DEFINITIONS.roles.length, BRAWLER_KIND);
  assert.equal(Object.keys(ACTOR_CLASSES).length, BRAWLER_KIND);
  assert.equal(GAME_DEFINITIONS.spawns[BRAWLER_PRESET], undefined);
  assert.equal(GAME_DEFINITIONS.interactions.length, BRAWLER_HIT);
});
