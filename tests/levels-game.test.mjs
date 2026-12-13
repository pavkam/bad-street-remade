import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { LEVEL_DEFINITIONS } from '../dist/game/levels/registry.js';
import { recordLevelGame } from './level-game-fixture.mjs';

const continuations = JSON.parse(readFileSync('tests/fixtures/level-continuations.json'));
const selected = process.env.BADSTR_TEST_LEVEL ? Number(process.env.BADSTR_TEST_LEVEL) : null;

for (const definition of LEVEL_DEFINITIONS.filter(
  (d) => d.id !== 1 && (!selected || d.id === selected),
)) {
  const checkpointCount = Object.keys(continuations[definition.id].entry).length;
  const scenarios = [
    ['alternating', 0],
    ['transition', 0],
    ...Array.from({ length: checkpointCount - 1 }, (_, i) => ['checkpoint-restart', i + 1]),
  ];

  for (const graphics of ['cga', 'ega']) {
    for (const [scenario, checkpoint] of scenarios) {
      test(`${graphics}: Level ${definition.id} checkpoint ${checkpoint} ${scenario}: frames, state, random calls and timed audio`, async () => {
        const before = await recordLevelGame(definition.id, checkpoint, graphics, scenario, true);
        const after = await recordLevelGame(definition.id, checkpoint, graphics, scenario, false);

        assert.ok(after.observed.some((entry) => entry.nativeLevel === definition.id));
        assert.deepEqual(
          after.observed.map(({ variant, difficulty }) => ({ variant, difficulty })),
          before.observed.map(({ variant, difficulty }) => ({ variant, difficulty })),
        );
        assert.deepEqual(after.rendered, before.rendered, 'Every presented frame and tick');
        assert.deepEqual(
          after.boundaries,
          before.boundaries,
          'All lifecycle boundaries and full projected state',
        );
        assert.deepEqual(after.sounds, before.sounds, 'Every actual timed speaker request');
        assert.deepEqual(after.randomCalls, before.randomCalls, 'Random consumption and order');

        if (scenario === 'transition') {
          assert.ok(
            after.observed.some((entry) => entry.variant === definition.nextId),
            'Original successor is entered',
          );
        }
      });
    }
  }
}
