import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';

// The first and end column of every restart point of the first five streets, as the streets state them.
const PICTURES = SHIPPED_STREETS.slice(0, 5);

function plainTable() {
  return PICTURES.map((street) =>
    street.checkpoints.map(({ at, gate }) => ({
      firstColumn: street.columnAt(at ?? 0),
      endColumn: street.columnAt(gate ?? 100),
    })),
  );
}

test('the restart points of the first five streets keep their columns', () => {
  assert.equal(
    createHash('sha256').update(JSON.stringify(plainTable())).digest('hex'),
    '2d1ee3393d98ff7bc3069357f1a6f8c32b8afe9d043e64ac550ad564960bda37',
  );
});
