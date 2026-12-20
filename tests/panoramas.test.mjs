import assert from 'node:assert/strict';
import { streetView } from '../dist/geometry.js';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const street = JSON.parse(
  readFileSync(new URL('./assets/street-layouts/grey-stoops.json', import.meta.url)),
);

test('street one places its first playable crop and its final edge in display coordinates', () => {
  assert.deepEqual(street.origin, { x: 0, y: 32 });
  assert.deepEqual(street.viewport, { width: 320, height: 168 });
  assert.equal(street.size.width, street.endColumn * street.columnWidth);
  assert.equal(street.size.height, street.viewport.height);
  const first = streetView(street.entries.opening.playableColumn, false);
  const last = streetView(street.endColumn, false);

  assert.deepEqual(first, { left: 0, top: 0, width: 320, height: 200 });
  assert.equal(first.height, street.origin.y + street.size.height);
  assert.equal(last.left + last.width, street.size.width);
});
