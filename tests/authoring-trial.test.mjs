import { combinationStrike, forwardStrike, sweep } from '../dist/units/player.js';
import { SHIPPED_PICTURES } from './adapters/shipped-panoramas.mjs';
import { ENTER_FROM_RIGHT } from '../dist/units/entry.js';
import { FAMILIES, unitPoses } from '../dist/units/families.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { hit } from '../dist/units/hit.js';
import { Impact } from '../dist/units/impact.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { fighter } from '../dist/units/enemies/fighter.js';
import { standardExit } from '../dist/units/enemies/walks.js';
import { cast } from '../dist/playfield/cast.js';
import { step } from '../dist/units/shared/frames.js';
import { TEN_STREETS } from './adapters/ten-streets.mjs';
import { street } from '../dist/streets/engine/index.js';
import { UnitKind } from './adapters/recorded/kinds.mjs';
import { startCast, startStreet } from './adapters/play-stage.mjs';
import { enterAuthoredStreet, runSession } from './adapters/street-game-fixture.mjs';
import { statesOf } from './adapters/street-units.mjs';

// The authoring trial: a family and a street written from docs/authoring-enemies.md and
// docs/authoring-streets.md, registered through the game's options only and played by the game.
const CHARGER_KIND = 'charger';
const CHARGER_PRESET = 'charger';
const THUG = cast(FAMILIES).kinds[UnitKind.Thug];
const poses = unitPoses[UnitKind.Thug].poses;
const RUN = [
  step(poses.WalkLongStride, { milliseconds: 56, ground: true, unitsPerSecond: 126 }),
  step(poses.WalkFeetTogether, { milliseconds: 56 }),
  step(poses.WalkFrontFootRaised, { milliseconds: 56 }),
];

/** Runs at the player on the thug's poses and strikes once when close; the timer sends it off. */
const chargerHit = hit(Impact.Combination, { height: 40, near: -20, far: 80, damage: 1 });
const chargerUnit = fighter((base) => {
  const starts = { [SpawnBehavior.Default]: () => actor.charge() };
  const actor = Object.assign(base, {
    starts,

    *charge() {
      actor.face('partner');
      actor.react('interruptible', {
        when: () => actor.horizontalPlayerDistance() < 60,
        play: () => actor.lunge(),
      });

      for (;;) {
        yield* actor.presentFrames(RUN);
      }
    },

    *lunge() {
      yield actor.presentFrame(RUN[1]);
      actor.strike(chargerHit);
      yield actor.presentFrame(RUN[2]);
      yield* standardExit(actor);
    },
  });

  return actor;
});

const CHARGER_SPAWN = {
  role: CHARGER_KIND,
  health: 2,
  entry: ENTER_FROM_RIGHT,
  timeoutMilliseconds: 26667,
};
const CHARGER = {
  kinds: {
    [CHARGER_KIND]: { unit: chargerUnit, size: THUG.attributes.size, sheet: UnitKind.Thug },
  },
  spawns: { [CHARGER_PRESET]: CHARGER_SPAWN },
};
const charger = { entries: { right: CHARGER_SPAWN } };
const families = [...FAMILIES, CHARGER];

const streets = [
  ...TEN_STREETS,
  street({
    timeLimitSeconds: 60,
    enemyReach: 60,
    fastMomentum: true,
    attacks: { up: combinationStrike, forward: forwardStrike, back: sweep },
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
      enterAuthoredStreet(name, game);

      if (name === 'stage.frame.after') {
        const present = statesOf(game).some((entity) => entity.role === CHARGER_KIND);

        if (present && entered < 0) {
          entered = frames;
        }

        startHealth ??= game.playfield.units.player.health;

        if (game.playfield.units.player.health < startHealth && struck < 0) {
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
  const stage = startStreet({ streets, families, streetIndex: 10 });

  const entered = stage.until(() => stage.present(CHARGER_KIND));
  const struck = stage.until(() => stage.player.blow.by !== undefined);
  const left = stage.until(() => !stage.present(CHARGER_KIND));

  assert.notEqual(entered, null, 'the charger entered');
  assert.notEqual(struck, null, 'its hit reached the player');
  assert.ok(stage.player.health < 10, 'the strike cost the player health');
  assert.notEqual(left, null, 'it left the street');
});

test('a charger is hit like any combatant, and a timeout sends it off the way a thug goes', () => {
  const stage = startCast({ families, cast: [{ preset: CHARGER_PRESET, x: 300 }] });
  const charger = stage.first(CHARGER_KIND);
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
