import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/game/actors/action.js';
import { CombatantActor } from '../dist/game/actors/combatant.js';
import { standardExit } from '../dist/game/actors/combat/locomotion.js';
import { FAMILIES, nextHit, nextKind, nextPreset, rolesOf } from '../dist/game/actors/families.js';
import { step } from '../dist/game/actors/shared/frames.js';
import { sheet } from '../dist/game/actors/mafioso/poses.js';
import { StreetRegistry } from '../dist/game/streets/registry.js';
import { ORIGINAL_SCENARIOS } from '../dist/scenarios/original-streets.js';
import { sixthStreet } from '../dist/scenarios/street-six.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { Facing } from '../dist/game/entities/motion-rules.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { GameComponents } from '../dist/game/components.js';
import { runSession } from './adapters/street-game-fixture.mjs';

// The authoring trial: a family and a street written from docs/authoring-enemies.md and
// docs/authoring-streets.md, registered through the game's options only and played by the game.
const CHARGER_KIND = nextKind(FAMILIES);
const CHARGER_PRESET = nextPreset(FAMILIES);
const CHARGER_HIT = nextHit(FAMILIES);
const MAFIOSO = rolesOf(FAMILIES)[EntityKind.Mafioso];
const poses = sheet.frames;
const RUN = [
  step(poses.WalkWide, { hold: 1, ground: true, speed: 7 }),
  step(poses.WalkUpright, { hold: 1 }),
  step(poses.WalkStep, { hold: 1 }),
];

/** Runs at the player on the mafioso's poses and strikes once when close; the timer sends it off. */
class ChargerActor extends CombatantActor {
  initialBehavior() {
    return this.select(() => this.charge(), 'spawn:default');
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
    [CHARGER_KIND]: { actor: ChargerActor, artwork: MAFIOSO.artwork, sheet: EntityKind.Mafioso },
  },
  spawns: { [CHARGER_PRESET]: CHARGER_SPAWN },
  hits: {
    [CHARGER_HIT]: { impact: Impact.Combination, height: -20, near: -10, far: 40, damage: 1 },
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

test('the full game plays the charger street with the charger family', async () => {
  let frames = 0;
  let entered = -1;
  let struck = -1;
  let left = -1;
  let startHealth;

  await runSession(
    'ega',
    (name, game) => {
      const { session, entities } = game.components;

      if (name === 'menu.ready') {
        game.keyboard.press('Digit4', '4');
      }

      if (name === 'stage.setup') {
        Object.assign(session.active, {
          streetId: 11,
          checkpoint: 0,
          completionCountdown: 250,
          stageNumber: 10,
        });
      }

      if (name === 'stage.frame.after') {
        const present = entities.items.some((entity) => entity.role === CHARGER_KIND);

        if (present && entered < 0) {
          entered = frames;
        }

        startHealth ??= entities.items[0].health;

        if (entities.items[0].health < startHealth && struck < 0) {
          struck = frames;
        }

        if (entered >= 0 && !present && left < 0) {
          left = frames;
        }

        return ++frames === 400 || left >= 0;
      }
    },
    { streets, families },
  );

  assert.ok(entered >= 0, 'the charger entered');
  assert.ok(struck > entered, 'its hit reached the player');
  assert.ok(left > struck, 'it left the street');
});

function component() {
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

  return { game, services };
}

function tick(game, services) {
  game.actors.prepareActions();
  game.actionFrames.advanceEntityActionFrames(services);
  game.entities.framesPending = 1;
  game.renderPreparation.prepareEntitiesForRendering();
  game.frames.updateEntitySpriteFrames();
}

test('the charger street spawns a charger that runs at the player, strikes and the timer sends it off', () => {
  const { game, services } = component();

  assert.ok(game.stage.startEncounter(11, 0));
  let entered = -1;
  let struck = -1;
  let left = -1;

  for (let n = 0; n < 600 && left < 0; n++) {
    game.stage.advanceEncounters();
    tick(game, services);
    const present = game.entities.items.some((entity) => entity.role === CHARGER_KIND);

    entered = present && entered < 0 ? n : entered;
    struck = game.entities.items[0].struckBy !== undefined && struck < 0 ? n : struck;
    left = entered >= 0 && !present ? n : left;
  }

  assert.ok(entered >= 0, 'the charger entered');
  assert.ok(struck > entered, 'its hit reached the player');
  assert.ok(game.entities.items[0].health < 10, 'the strike cost the player health');
  assert.ok(left > struck, 'it left the street');
});

test('a charger is hit like any combatant, and a timeout sends it off the way a mafioso goes', () => {
  const { game, services } = component();

  game.entityAssets.initializeEntityFromDescriptor(0, SpawnPreset.Player);
  game.entityAssets.initializeEntityFromDescriptor(1, CHARGER_PRESET);
  game.entities.items[0].x = 100;
  game.entities.items[1].x = 300;
  game.actors.get(1).requestImpact(Impact.Low);
  const healths = new Set();

  for (let n = 0; n < 80; n++) {
    tick(game, services);
    healths.add(game.entities.items[1].health);
  }

  assert.ok(
    [...healths].some((health) => health < 2),
    'the hit cost the charger health',
  );
  game.entities.items[1].timeoutTrigger = 1;

  for (let n = 0; n < 400 && game.entities.items[1].role === CHARGER_KIND; n++) {
    tick(game, services);
  }

  assert.notEqual(game.entities.items[1].role, CHARGER_KIND, 'the timeout made it leave');
});
