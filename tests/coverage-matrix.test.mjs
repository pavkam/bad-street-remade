import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  categories,
  documentUrl,
  factsOf,
  matrix,
  registeredTapes,
  renderMatrix,
} from './replays/coverage-matrix.mjs';
import { RECORDED_HALF } from './graphics.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const { records } = read('./replays/observations.json');
const random = read('./replays/random.json');
const tapes = registeredTapes();

test('the checked-in coverage matrix is the one generated from the registry', () => {
  assert.equal(
    readFileSync(documentUrl, 'utf8'),
    renderMatrix(),
    'run: node tests/replays/coverage-matrix.mjs --write',
  );
});

test('every registered tape has a row, an original observation and a random tape', () => {
  const rows = renderMatrix();

  for (const tape of tapes) {
    assert.ok(rows.includes(`| ${tape.id} |`), `${tape.id} has no row in the tape table`);
    assert.ok(factsOf(tape).length > 0, `${tape.id} establishes no matrix fact`);
    assert.ok(random[tape.id], `${tape.id} has no random tape`);

    assert.ok(
      records[`${tape.id}/${RECORDED_HALF}`],
      `${tape.id}/${RECORDED_HALF} has no observation`,
    );
  }
});

test('no recorded observation or random tape lacks a registered tape', () => {
  const ids = new Set(tapes.map(({ id }) => id));

  for (const key of Object.keys(records)) {
    assert.ok(
      ids.has(key.replace(/\/(cga|ega)$/, '')),
      `observation ${key} has no registered tape`,
    );
  }

  for (const id of Object.keys(random)) {
    assert.ok(ids.has(id), `random tape ${id} has no registered tape`);
  }
});

test('every street has opening and ending coverage', () => {
  const table = matrix();

  for (const category of ['opening', 'ending']) {
    for (const [level, ids] of Object.entries(table[category])) {
      assert.ok(ids.length > 0, `street ${level} has no ${category} tape`);
    }
  }
});

test('every street has an input-only clear', () => {
  const clear = matrix()['input-only'];
  const gaps = Object.entries(clear)
    .filter(([, ids]) => ids.length === 0)
    .map(([level]) => Number(level));

  // A street joins this list only while its clear is missing; none is open now (street 9's clear loses one life).
  assert.deepEqual(gaps, []);
  assert.equal(categories.length, Object.keys(matrix()).length);
});
