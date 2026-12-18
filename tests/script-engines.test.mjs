import assert from 'node:assert/strict';
import test from 'node:test';
import { UnitBeat, UnitScript } from '../dist/units/unit-script.js';
import { UnitKind } from '../dist/units/kinds.js';
import { encounter as createEncounter } from '../dist/streets/engine/encounter.js';

// The street's engine is its encounter: it runs the street's script, retries a blocked step and
// answers wave repeats. An actor's engine runs one action's generator and survives a cancel from
// inside its own step.

/** An encounter that plays `play` as the only stretch of a street whose camera is `camera`. */
function encounterOf(play, camera) {
  const street = {
    checkpoints: [{ play }],
    columnAt: (percent) => percent,
    percentOf: (place) => place,
  };
  const host = {
    hasPassedColumn: camera.hasPassedColumn,
    enter: () => 'spawned',
    spawns: { [UnitKind.Player]: { role: UnitKind.Player } },
  };
  const encounter = createEncounter(host, street, 0);

  assert.equal(Object.getPrototypeOf(encounter), Object.prototype);
  const { tick } = encounter;

  tick();
  assert.equal(encounter.status, 'yielded', 'the player enters first');

  return encounter;
}

test('the encounter runs a wave and awards its checkpoint through the host alone', () => {
  const player = { role: UnitKind.Player };
  const guard = { role: UnitKind.Mafioso };
  const cast = { entries: { right: guard } };
  const events = [];
  let present = true;
  const host = {
    spawns: { [UnitKind.Player]: player, guard },
    enter(spawn) {
      events.push(spawn);

      return 'spawned';
    },
    triggerEnemyTimeouts(spawn) {
      assert.equal(spawn, guard);
      events.push('timeout');
    },
    hasAnyOf(spawn) {
      assert.equal(spawn, guard);

      return present;
    },
    reachCheckpoint(index) {
      events.push(index);
    },
  };
  const street = {
    checkpoints: [
      {
        *play(scene) {
          const enemy = yield* scene.spawn(cast, 'Guard');

          scene.triggerEnemyTimeouts(cast);
          yield scene.defeated(enemy);
        },
      },
      {
        *play(scene) {
          yield* scene.spawn(cast, 'Returning guard');
        },
      },
    ],
  };
  const encounter = createEncounter(host, street, 0);

  encounter.advance();
  assert.deepEqual(events, [player]);
  encounter.advance();
  assert.equal(encounter.status, 'waiting');
  assert.deepEqual(events, [player, guard, 'timeout']);
  present = false;
  encounter.advance();
  assert.deepEqual(events, [player, guard, 'timeout', 1, guard]);
  assert.equal(encounter.status, 'finished');
});

test('a blocked step is tried again each update without replaying earlier effects', () => {
  const effects = [];
  let passed = false;
  let asked = 0;
  const encounter = encounterOf(
    function* (scene) {
      effects.push('start');
      yield scene.waitPast(10);
      effects.push('after-wait');
    },
    {
      hasPassedColumn: () => {
        asked++;

        return passed;
      },
    },
  );

  assert.equal(encounter.tick(), false);
  assert.equal(encounter.status, 'waiting');
  assert.deepEqual(effects, ['start']);
  assert.equal(asked, 1);
  encounter.tick();
  assert.equal(asked, 2);
  assert.deepEqual(effects, ['start']);
  passed = true;
  assert.equal(encounter.tick(), true);
  assert.deepEqual(effects, ['start', 'after-wait']);
  assert.equal(encounter.status, 'finished');
  assert.equal(encounter.tick(), true);
});

test('cancelling a blocked script cleans it up once without retrying or running later steps', () => {
  const effects = [];
  let asked = 0;
  const encounter = encounterOf(
    function* (scene) {
      try {
        yield scene.waitPast(10);
        effects.push('must-not-run');
      } finally {
        effects.push('cleanup');
      }
    },
    {
      hasPassedColumn: () => {
        asked++;

        return false;
      },
    },
  );

  encounter.tick();
  const { cancel } = encounter;

  cancel();
  cancel();
  assert.deepEqual(effects, ['cleanup']);
  assert.equal(asked, 1);
  assert.equal(encounter.status, 'cancelled');
  assert.equal(encounter.tick(), true);
});

test("a wave repeat keeps its decision across an update as the script's reply", () => {
  const effects = [];
  let passed = false;
  const encounter = encounterOf(
    function* (scene) {
      do {
        effects.push('wave');
      } while (yield scene.repeatThrough(10));

      effects.push('finished');
    },
    { hasPassedColumn: () => passed },
  );

  encounter.tick();
  assert.deepEqual(effects, ['wave']);
  assert.equal(encounter.status, 'yielded');
  encounter.tick();
  assert.deepEqual(effects, ['wave', 'wave']);
  passed = true;
  encounter.tick();
  assert.deepEqual(effects, ['wave', 'wave', 'wave', 'finished']);
  assert.equal(encounter.status, 'finished');
});

test('an action that replaces itself from inside its step is cancelled once the step returns', () => {
  const effects = [];

  function replace() {
    script.cancel();
    effects.push('replaced');

    return UnitBeat.Pause;
  }

  const script = new UnitScript(function* () {
    try {
      yield replace();
      effects.push('must-not-run');
    } finally {
      effects.push('cleanup');
    }
  });

  script.tick();
  assert.deepEqual(effects, ['replaced', 'cleanup']);
  assert.equal(script.status, 'cancelled');
});

test('an action runs to its next pause, and a pause resumes in the next update', () => {
  const effects = [];
  const script = new UnitScript(function* () {
    effects.push('first');
    yield UnitBeat.Continue;
    effects.push('same-update');
    yield UnitBeat.Pause;
    effects.push('next-update');
  });

  assert.deepEqual(effects, []);
  script.tick();
  assert.deepEqual(effects, ['first', 'same-update']);
  assert.equal(script.status, 'yielded');
  script.tick();
  assert.deepEqual(effects, ['first', 'same-update', 'next-update']);
  assert.equal(script.status, 'finished');
});
