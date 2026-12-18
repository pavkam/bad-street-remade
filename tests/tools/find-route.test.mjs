import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { drawOf, edgesOf, keysOf, sameWithoutPictures } from '../../tools/baseline/find-route.mjs';

// tools/baseline/find-route.mjs searches a tape's keys again after a change of play. These are the
// rules it stands on: how a re-recorded tape gets its random draws, how keys are written, and that the
// game plays the same when no picture is composed, which is how the search plays it.

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

test('a re-recorded draw is the recorded value below the bound now asked', () => {
  const recorded = [
    [9, 200, 170],
    [13, 200, 73],
  ];

  assert.equal(drawOf(recorded, 0, 200), 170);
  assert.equal(drawOf(recorded, 0, 4), 2);
  assert.equal(drawOf(recorded, 1, 50), 23);
});

test('a draw past the recording depends only on its number and stays below the bound', () => {
  const recorded = [[9, 200, 170]];

  for (let n = 1; n < 500; n++) {
    const value = drawOf(recorded, n, 200);

    assert.ok(Number.isInteger(value) && value >= 0 && value < 200, `request ${n} gets ${value}`);
    assert.equal(drawOf([], n, 200), value, 'the same whatever was recorded before it');
    assert.equal(drawOf(recorded, n, 4), value % 4, 'taken below a smaller bound');
  }

  const values = new Set(Array.from({ length: 500 }, (_, n) => drawOf([], n, 200)));

  assert.ok(values.size > 150, 'the values are spread over the bound');
});

test('keys and edges are two writings of the same presses', () => {
  const edges = [
    [1, 'ArrowRight', true],
    [1, 'ArrowUp', true],
    [16, 'ArrowUp', false],
    [16, 'Enter', true],
    [43, 'ArrowRight', false],
    [43, 'Enter', false],
  ];
  const keys = keysOf(edges);

  assert.deepEqual(keys, { ArrowRight: [1, 43], ArrowUp: [1, 16], Enter: [16, 43] });
  assert.deepEqual(edgesOf(keys), [
    [1, 'ArrowRight', true],
    [1, 'ArrowUp', true],
    [16, 'ArrowUp', false],
    [16, 'Enter', true],
    [43, 'ArrowRight', false],
    [43, 'Enter', false],
  ]);
  assert.throws(() => keysOf([...edges, [50, 'Enter', false]]), /turns twice/);
});

for (const id of ['opening-7', 'bomb', 'checkpoint-death']) {
  test(`${id} plays the same without its picture composed`, async () => {
    assert.ok(await sameWithoutPictures(ROOT, id));
  });
}
