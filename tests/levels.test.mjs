import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { LEVEL_DEFINITIONS } from '../dist/game/levels/registry.js';
import { STAGES as ORIGINAL_STAGES } from '../.analysis/test-data-codecs/data-stages.js';
import { scheduleFixture } from './level-fixture.mjs';

const continuations = JSON.parse(readFileSync('tests/fixtures/level-continuations.json'));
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

for (const definition of LEVEL_DEFINITIONS.filter(
  (d) => d.id !== 1 && (!selected || d.id === selected),
)) {
  const entries = Object.keys(continuations[definition.id].entry);

  test(`Level ${definition.id}: native activation, restart entries and original configuration`, () => {
    const original = ORIGINAL_STAGES[definition.id];

    assert.deepEqual(definition, {
      id: definition.id,
      nextId: original.nextVariant,
      timeLimitSeconds: original.timeTens * 100 + original.timeOnes * 10,
      backgroundLayout: original.backgroundColor,
      colors: {
        primary: original.foregroundColorA,
        secondary: original.foregroundColorB,
        backdrop: original.backdrop,
      },
    });

    for (const [difficulty, entry] of entries.entries()) {
      const game = new GameComponents();

      game.session.active.variant = definition.id;
      game.session.active.difficulty = difficulty;
      game.session.initializeStageSpawnStream();
      assert.equal(game.stage.level.definition, definition);
      assert.equal(game.stage.level.entryCheckpoint, entry);
    }

    const source = readFileSync(`src/game/levels/level_${names[definition.id]}.ts`, 'utf8');

    assert.doesNotMatch(source, /STAGE_STEPS|STAGE_SCRIPTS|stageStep\d|stage-scripts/);
    assert.match(source, /yield this\.spawnPlayer/);
  });

  for (const [checkpoint] of entries.entries()) {
    for (const scenario of ['ordinary', 'backpressure', 'allocation-results', 'wrapped-world']) {
      test(`Level ${definition.id} checkpoint ${checkpoint}: complete schedule under ${scenario}`, () => {
        const current = scheduleFixture(definition.id, checkpoint, false, scenario);
        const previous = scheduleFixture(definition.id, checkpoint, true, scenario);
        let tracePosition = 0;
        let finishedAt = null;
        let blocked = 0;

        for (let tick = 0; tick < 960; tick++) {
          const before = previous.advance(tick);
          const after = current.advance(tick);

          assert.equal(after.spawned, before.spawned, `tick ${tick}: spawn count`);
          assert.equal(after.yielded, before.yielded, `tick ${tick}: update boundary`);
          assert.deepEqual(
            current.trace.slice(tracePosition),
            previous.trace.slice(tracePosition),
            `tick ${tick}: all allocation attempts`,
          );
          tracePosition = current.trace.length;
          assert.deepEqual(
            current.image.bytes,
            previous.image.bytes,
            `tick ${tick}: full projected game state`,
          );
          blocked += Number(current.trace.at(-1)?.available === false);

          if (current.game.stage.finished && finishedAt === null) {
            finishedAt = tick;
          }
        }

        assert.notEqual(finishedAt, null, 'Complete schedule reaches its original finish');

        if (scenario === 'backpressure') {
          assert.ok(blocked > 0, 'Injected capacity stalls actually occur');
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
