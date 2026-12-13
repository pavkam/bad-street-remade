import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { LEVEL_DEFINITIONS } from '../dist/game/levels/registry.js';
import { scheduleFixture } from './level-fixture.mjs';

const selected = process.env.BADSTR_TEST_LEVEL ? Number(process.env.BADSTR_TEST_LEVEL) : null;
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

for (const definition of LEVEL_DEFINITIONS.filter((d) => !selected || d.id === selected)) {
  const entries = [1, 2, 6, 7].includes(definition.id)
    ? ['opening', 'second-encounter']
    : ['opening', 'second-encounter', 'final-encounter'];

  test(`Level ${definition.id}: authored activation and restart entries`, () => {
    for (const [difficulty, entry] of entries.entries()) {
      const game = new GameComponents();

      game.session.active.variant = definition.id;
      game.session.active.difficulty = difficulty;
      game.session.initializeStageSpawnStream();
      assert.equal(game.stage.level.definition, definition);
      assert.equal(game.stage.level.entryCheckpoint, entry);
    }

    const sourceFile =
      definition.id <= 3
        ? `src/scenarios/level-${names[definition.id]}.ts`
        : `src/game/levels/level_${names[definition.id]}.ts`;
    const source = readFileSync(sourceFile, 'utf8');

    assert.doesNotMatch(source, /STAGE_STEPS|STAGE_SCRIPTS|stageStep\d|stage-scripts/);
    assert.match(source, /yield (?:this|scene)\.spawnPlayer/);
  });

  for (const [checkpoint] of entries.entries()) {
    for (const scenario of ['ordinary', 'backpressure', 'allocation-results', 'wrapped-world']) {
      test(`Level ${definition.id} checkpoint ${checkpoint}: complete schedule under ${scenario}`, () => {
        const current = scheduleFixture(definition.id, checkpoint, scenario);

        for (let tick = 0; tick < 960 && !current.game.stage.encounter.finished; tick++) {
          current.advance(tick);
        }

        assert.equal(current.game.stage.encounter.finished, true, 'The level schedule completes');

        if (scenario === 'backpressure') {
          assert.ok(current.stalled, 'Capacity stalls were exercised');
        }

        assert.equal(current.game.session.active.difficulty, entries.length - 1);
      });
    }
  }
}

test('native stage progression preserves the original variant order and rejects invalid checkpoints', () => {
  const order = [1];
  const game = new GameComponents();

  while (order.length < 11) {
    game.session.active.variant = order.at(-1);
    order.push(game.session.advanceStageState().variant);
  }

  assert.deepEqual(order, [1, 2, 3, 4, 5, 6, 7, 9, 8, 10, 6]);

  for (const [variant, difficulty] of [
    [0, 0],
    [11, 0],
    [1, 2],
    [2, 2],
    [3, 3],
    [10, 3],
  ]) {
    game.session.active.variant = variant;
    game.session.active.difficulty = difficulty;
    assert.throws(() => game.session.initializeStageSpawnStream(), /Unsupported stage/);
  }

  assert.equal(game.stage.level, null);
  assert.throws(() => game.stage.advanceEncounters(), /No level/);
});
