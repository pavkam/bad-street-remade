import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/game/actors/action.js';
import { CombatantActor } from '../dist/game/actors/combatant.js';
import { standardExit } from '../dist/game/actors/combat/locomotion.js';
import { FAMILIES, interactionsOf, rolesOf } from '../dist/game/actors/families.js';
import { step } from '../dist/game/actors/shared/frames.js';
import { sheet } from '../dist/game/actors/mafioso/poses.js';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { StreetRegistry } from '../dist/game/streets/registry.js';
import { ORIGINAL_SCENARIOS } from '../dist/scenarios/original-streets.js';
import { sixthStreet } from '../dist/scenarios/street-six.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { Facing } from '../dist/game/entities/motion-rules.js';
import { GameComponents } from '../dist/game/components.js';

// The authoring trial: a family and a street written from docs/authoring-enemies.md and
// docs/authoring-streets.md alone, and played through the registry options.
const CHARGER_KIND = rolesOf(FAMILIES).length;
const CHARGER_PRESET = 22;

// FRICTION: the shared reactions resolve poses in the global actorPoses table, keyed by kind.
actorPoses[CHARGER_KIND] = actorPoses[EntityKind.Mafioso];
// FRICTION: scene.spawn finds a cast's preset by scanning the closed SpawnPreset enum.
SpawnPreset[CHARGER_PRESET] = 'Charger';
SpawnPreset.Charger = CHARGER_PRESET;
const CHARGER_HIT = interactionsOf(FAMILIES).length;
const MAFIOSO = rolesOf(FAMILIES)[EntityKind.Mafioso];
const poses = sheet.frames;
const RUN = [
  step(poses.WalkWide, { hold: 1, ground: true, speed: 7 }),
  step(poses.WalkUpright, { hold: 1 }),
  step(poses.WalkStep, { hold: 1 }),
];

/** Runs at the player on the mafioso's poses, strikes once when close, then leaves the street. */
class ChargerActor extends CombatantActor {
  initialBehavior() {
    return this.select(() => this.charge(), 'spawn:default');
  }

  timeoutResponse() {
    return this.select(() => standardExit(this), 'timeout', { facingOnRefresh: Facing.Left });
  }

  *charge() {
    this.face('linked');
    this.react('interruptible', () => this.horizontalPlayerDistance() < 30, {
      create: () => this.strike(),
    });

    for (;;) {
      yield* this.presentFrames(RUN);
    }
  }

  *strike() {
    yield this.presentFrame(RUN[1]);
    this.interact({ definition: CHARGER_HIT });
    yield this.presentFrame(RUN[2]);
    yield* standardExit(this);
  }
}

const CHARGER_SPAWN = {
  role: CHARGER_KIND,
  health: 2,
  entry: { sceneX: 380, facing: Facing.Left },
  timeoutSteps: 30,
};
const CHARGER = {
  kinds: {
    [CHARGER_KIND]: {
      actor: ChargerActor,
      artwork: MAFIOSO.artwork,
      firstFrame: MAFIOSO.firstFrame,
    },
  },
  spawns: { [CHARGER_PRESET]: CHARGER_SPAWN },
  hits: {
    [CHARGER_HIT]: { impact: Impact.Combination, height: -20, near: 12, far: 25, damage: 1 },
  },
};
const charger = { entries: { right: CHARGER_SPAWN } };
const families = [...FAMILIES, CHARGER];

const chargerStreet = {
  id: 11,
  nextId: 6,
  timeLimitSeconds: 60,
  enemyReach: 30,
  fastMomentum: true,
  artVariant: 6,
  backgroundLayout: 0,
  colors: sixthStreet.colors,
};

function* playChargerStreet(scene) {
  yield scene.spawnPlayer('Enter the charger street');
  yield scene.spawn(charger, 'Charger', { from: 'right' });
  yield scene.waitForEnemies(charger, 'Charger gone');
}

const streets = new StreetRegistry([
  ...ORIGINAL_SCENARIOS,
  { definition: chargerStreet, entries: ['opening'], play: playChargerStreet },
]);

// FRICTION: BadstrGame builds its GameComponents from `streets` only, so the full game cannot be given
// the families; the street is played at the component level instead (documented below).
test.skip('the full game plays the charger street with the charger family', () => {});

test('the charger street spawns a charger that runs at the player, strikes and leaves', () => {
  const game = new GameComponents(() => 0, { streets, families });

  game.session.mode = { kind: 'players', count: 1 };
  game.session.activePlayerOrdinal = 1;
  game.session.active.streetId = 11;
  game.scenes.resetStageAttackProgress();
  game.entityAssets.resetEntityPool();
  game.session.initializeEntityHeightLanes();
  const services = game.actionFrames.createEntityActionServices({
    controls: { readHeldButtons: () => 0 },
    redrawLives() {},
  });

  assert.ok(game.stage.startEncounter(11, 0));
  let entered = -1;
  let struck = -1;
  let left = -1;

  for (let tick = 0; tick < 400 && !game.stage.encounter.finished; tick++) {
    game.stage.advanceEncounters();
    game.actors.prepareActions();
    game.actionFrames.advanceEntityActionFrames(services);
    game.entities.framesPending = 1;
    game.renderPreparation.prepareEntitiesForRendering();
    game.frames.updateEntitySpriteFrames();
    const slot = game.entities.items.findIndex((entity) => entity.role === CHARGER_KIND);

    if (slot >= 0 && entered < 0) {
      entered = tick;
    }

    if (
      game.entities.items[0].struckBy === game.actorContext.interactions[CHARGER_HIT] &&
      struck < 0
    ) {
      struck = tick;
    }

    if (entered >= 0 && slot < 0 && left < 0) {
      left = tick;
    }
  }

  assert.ok(entered >= 0, 'the charger entered');
  assert.ok(struck > entered, 'its hit reached the player');
  assert.ok(left > struck, 'it left the street');
  assert.ok(game.entities.items[0].health < 10, 'the strike cost the player health');
  assert.ok(game.stage.encounter.finished, 'the street ended when the charger was gone');
});

test('a charger is hit like any combatant: the shared reactions need nothing authored', () => {
  const game = new GameComponents(() => 0, { streets, families });

  game.session.mode = { kind: 'players', count: 1 };
  game.session.activePlayerOrdinal = 1;
  game.session.active.streetId = 11;
  game.scenes.resetStageAttackProgress();
  game.entityAssets.resetEntityPool();
  game.session.initializeEntityHeightLanes();
  game.entityAssets.initializeEntityFromDescriptor(0, SpawnPreset.Player);
  game.entityAssets.initializeEntityFromDescriptor(1, CHARGER_PRESET);
  game.entities.items[0].x = 100;
  game.entities.items[1].x = 300;
  const services = game.actionFrames.createEntityActionServices({
    controls: { readHeldButtons: () => 0 },
    redrawLives() {},
  });
  const seen = new Set();

  game.actors.get(1).requestImpact(Impact.Low);

  for (let tick = 0; tick < 80; tick++) {
    game.actors.prepareActions();
    game.actionFrames.advanceEntityActionFrames(services);
    game.entities.framesPending = 1;
    game.renderPreparation.prepareEntitiesForRendering();
    game.frames.updateEntitySpriteFrames();
    seen.add(game.entities.items[1].health);
  }

  assert.ok(
    [...seen].some((health) => health < 2),
    'the hit cost the charger health',
  );
});
