import { CombinationStrike, ForwardStrike, Sweep } from '../dist/units/player/actions/index.js';
import { SHIPPED_PICTURES } from './adapters/shipped-panoramas.mjs';
import { ENTER_FROM_RIGHT } from '../dist/streets/entry.js';
import { actorPoses, FAMILIES } from '../dist/units/families.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/combat/impact.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { Fighter } from '../dist/units/enemies/fighter.js';
import { standardExit } from '../dist/units/enemies/walks.js';
import { rolesOf } from '../dist/units/cast.js';
import { step } from '../dist/units/shared/frames.js';
import { ORIGINAL_TEN } from './adapters/original-streets.mjs';
import { Street } from '../dist/streets/street.js';
import { ActorKind } from '../dist/units/kinds.js';
import { startCast, startStreet } from './adapters/play-stage.mjs';
import { enterAuthoredStreet, runSession } from './adapters/street-game-fixture.mjs';

// The authoring trial: a family and a street written from docs/authoring-enemies.md and
// docs/authoring-streets.md, registered through the game's options only and played by the game.
const CHARGER_KIND = 'charger';
const CHARGER_PRESET = 'charger';
const CHARGER_HIT = 'charger-lunge';
const MAFIOSO = rolesOf(FAMILIES)[ActorKind.Mafioso];
const poses = actorPoses[ActorKind.Mafioso].poses;
const RUN = [
  step(poses.WalkWide, { hold: 1, ground: true, speed: 7 }),
  step(poses.WalkUpright, { hold: 1 }),
  step(poses.WalkStep, { hold: 1 }),
];

/** Runs at the player on the mafioso's poses and strikes once when close; the timer sends it off. */
class ChargerActor extends Fighter {
  starts = { [SpawnBehavior.Default]: () => this.charge() };

  *charge() {
    this.face('partner');
    this.react('interruptible', () => this.horizontalPlayerDistance() < 60, {
      create: () => this.lunge(),
    });

    for (;;) {
      yield* this.presentFrames(RUN);
    }
  }

  *lunge() {
    yield this.presentFrame(RUN[1]);
    this.strike({ definition: CHARGER_HIT });
    yield this.presentFrame(RUN[2]);
    yield* standardExit(this);
  }
}

const CHARGER_SPAWN = {
  role: CHARGER_KIND,
  health: 2,
  entry: ENTER_FROM_RIGHT,
  timeoutFrames: 480,
};
const CHARGER = {
  kinds: {
    [CHARGER_KIND]: { actor: ChargerActor, size: MAFIOSO.size, sheet: ActorKind.Mafioso },
  },
  spawns: { [CHARGER_PRESET]: CHARGER_SPAWN },
  hits: {
    [CHARGER_HIT]: { impact: Impact.Combination, height: 40, near: -20, far: 80, damage: 1 },
  },
};
const charger = { entries: { right: CHARGER_SPAWN } };
const families = [...FAMILIES, CHARGER];

const streets = [
  ...ORIGINAL_TEN,
  new Street({
    id: 11,
    nextId: 6,
    timeLimitSeconds: 60,
    enemyReach: 60,
    fastMomentum: true,
    attacks: { up: CombinationStrike, forward: ForwardStrike, back: Sweep },
    panorama: SHIPPED_PICTURES.get('street-1'),
    checkpoints: [
      {
        *play(scene) {
          yield* scene.spawn(charger, 'Charger', { from: 'right' });
          yield scene.waitForEnemies(charger, 'Charger gone');
        },
      },
    ],
  }),
];

test('the full game plays the charger street with the charger family', async () => {
  let frames = 0;
  let entered = -1;
  let struck = -1;
  let left = -1;
  let startHealth;

  await runSession(
    (name, game) => {
      const { slots } = game;

      enterAuthoredStreet(name, game);

      if (name === 'stage.frame.after') {
        const present = slots.items.some((entity) => entity.role === CHARGER_KIND);

        if (present && entered < 0) {
          entered = frames;
        }

        startHealth ??= slots.items[0].health;

        if (slots.items[0].health < startHealth && struck < 0) {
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

test('the charger street spawns a charger that runs at the player, strikes and the timer sends it off', () => {
  const stage = startStreet({ streets, families, streetId: 11 });

  const entered = stage.until(() => stage.present(CHARGER_KIND));
  const struck = stage.until(() => stage.player.blow.by !== undefined);
  const left = stage.until(() => !stage.present(CHARGER_KIND));

  assert.notEqual(entered, null, 'the charger entered');
  assert.notEqual(struck, null, 'its hit reached the player');
  assert.ok(stage.player.health < 10, 'the strike cost the player health');
  assert.notEqual(left, null, 'it left the street');
});

test('a charger is hit like any combatant, and a timeout sends it off the way a mafioso goes', () => {
  const stage = startCast({ families, cast: [{ preset: CHARGER_PRESET, x: 300 }] });
  const [, charger] = stage.slots;
  const healths = new Set();

  stage.blow(CHARGER_KIND, Impact.Low);

  for (let n = 0; n < 12; n++) {
    stage.update();
    healths.add(charger.health);
  }

  assert.ok(
    [...healths].some((health) => health < 2),
    'the hit cost the charger health',
  );
  assert.ok(stage.present(CHARGER_KIND), 'it is still on the stage when its time runs out');
  stage.timeout(CHARGER_KIND);

  assert.notEqual(
    stage.until(() => charger.role !== CHARGER_KIND, 400),
    null,
    'the timeout made it leave',
  );
});
