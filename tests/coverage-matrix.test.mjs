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
import { PROFILES } from './graphics.mjs';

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

test('every registered tape has a row, both profile observations and a random tape', () => {
  const rows = renderMatrix();

  for (const tape of tapes) {
    assert.ok(rows.includes(`| ${tape.id} |`), `${tape.id} has no row in the tape table`);
    assert.ok(factsOf(tape).length > 0, `${tape.id} establishes no matrix fact`);
    assert.ok(random[tape.id], `${tape.id} has no random tape`);

    for (const profile of PROFILES) {
      assert.ok(records[`${tape.id}/${profile}`], `${tape.id}/${profile} has no observation`);
    }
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

test('every street has opening and ending coverage in both profiles', () => {
  const table = matrix();

  for (const category of ['opening', 'ending']) {
    for (const [level, cells] of Object.entries(table[category])) {
      for (const [profile, ids] of Object.entries(cells)) {
        assert.ok(ids.length > 0, `street ${level} ${profile} has no ${category} tape`);
      }
    }
  }
});

test('every street has an input-only clear', () => {
  const clear = matrix()['input-only'];
  const gaps = Object.entries(clear)
    .filter(([, cells]) => cells.cga.length === 0 || cells.ega.length === 0)
    .map(([level]) => Number(level));

  // A street joins this list only while its clear is missing; none is open now (street 9's clear loses one life).
  assert.deepEqual(gaps, []);
  assert.equal(categories.length, Object.keys(matrix()).length);
});
