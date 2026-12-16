import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { FAMILIES } from '../dist/game/actors/families.js';
import { GameComponents } from '../dist/game/components.js';
import { firstStreet } from '../dist/scenarios/street-one.js';
import { STREET_DEFINITIONS } from './adapters/shipped.mjs';
import { scheduleFixture } from './adapters/street-fixture.mjs';
import { activeEncounter } from './adapters/engine-views.mjs';

const selected = process.env.BADSTR_TEST_STREET ? Number(process.env.BADSTR_TEST_STREET) : null;
const names = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
];

for (const definition of STREET_DEFINITIONS.filter((d) => !selected || d.id === selected)) {
  const entries = [1, 2, 6, 7].includes(definition.id)
    ? ['opening', 'second-encounter']
    : ['opening', 'second-encounter', 'final-encounter'];

  test(`Street ${definition.id}: authored activation and restart entries`, () => {
    for (const [checkpoint, entry] of entries.entries()) {
      const game = new GameComponents();

      game.session.active.streetId = definition.id;
      game.session.active.checkpoint = checkpoint;
      game.stage.startActiveStreet();
      assert.equal(activeEncounter(game.stage).definition, definition);
      assert.equal(activeEncounter(game.stage).entryCheckpoint, entry);
    }

    const source = readFileSync(`src/scenarios/street-${names[definition.id]}.ts`, 'utf8');

    assert.doesNotMatch(source, /STAGE_STEPS|STAGE_SCRIPTS|stageStep\d|stage-scripts/);
    assert.match(source, /yield (?:this|scene)\.spawnPlayer/);
  });

  for (const [checkpoint] of entries.entries()) {
    for (const scenario of ['ordinary', 'backpressure', 'allocation-results', 'wrapped-world']) {
      test(`Street ${definition.id} checkpoint ${checkpoint}: complete schedule under ${scenario}`, () => {
        const current = scheduleFixture(definition.id, checkpoint, scenario);

        for (let tick = 0; tick < 960 && !current.game.stage.encounter.finished; tick++) {
          current.advance(tick);
        }

        assert.equal(current.game.stage.encounter.finished, true, 'The street schedule completes');

        if (scenario === 'backpressure') {
          assert.ok(current.stalled, 'Capacity stalls were exercised');
        }

        assert.equal(current.game.session.active.checkpoint, entries.length - 1);
      });
    }
  }
}

test('native stage progression preserves the original variant order and rejects invalid checkpoints', () => {
  const order = [1];
  const game = new GameComponents();

  while (order.length < 11) {
    game.session.active.streetId = order.at(-1);
    order.push(game.session.advanceStageState().streetId);
  }

  assert.deepEqual(order, [1, 2, 3, 4, 5, 6, 7, 9, 8, 10, 6]);

  for (const [variant, checkpoint] of [
    [0, 0],
    [11, 0],
    [1, 2],
    [2, 2],
    [3, 3],
    [10, 3],
  ]) {
    game.session.active.streetId = variant;
    game.session.active.checkpoint = checkpoint;
    assert.throws(() => game.stage.startActiveStreet(), /Unsupported stage/);
  }

  assert.equal(activeEncounter(game.stage), null);
  assert.throws(() => game.stage.advanceEncounters(), /No encounter/);
});

test('a game given its own copy of the families still selects the authored schedule', () => {
  const custom = new GameComponents(undefined, { families: [...FAMILIES] });

  custom.session.active.streetId = 1;
  custom.stage.startActiveStreet();
  assert.equal(activeEncounter(custom.stage).definition, firstStreet);
});
