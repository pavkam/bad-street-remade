import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameParameters } from '../dist/parameters.js';

// docs/evidence/original-numbers.md lists every value of parameters.ts with the original's value and where it
// was read, so a number nobody has explained shows at once.
const doc = readFileSync(new URL('../docs/evidence/original-numbers.md', import.meta.url), 'utf8');

/** How the table writes a value: as the code does. */
function written(value) {
  return Array.isArray(value) ? JSON.stringify(value) : String(value);
}

/**
 * The original column equals the code, or says what the original had (a value first, then why), or is
 * `n/a` for a browser-only value, or the note says DIFFERS first.
 */
function assertOriginal(label, code, original, note) {
  const same = original === '=' || original === code || original.startsWith(`${code} `);

  if (original === 'n/a') {
    assert.match(note, /^browser only/, `${label}: only browser-side values have no original`);
  } else if (!same) {
    assert.match(note, /^DIFFERS/, `${label}: original ${original} differs from the code ${code}`);
  } else {
    assert.doesNotMatch(note, /^DIFFERS/, label);
  }
}

/** The leaves of the parameters: a number or an array of numbers, by dotted path. */
function leaves(object, prefix = '') {
  return Object.entries(object).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;

    return typeof value === 'number' || Array.isArray(value)
      ? [[path, value]]
      : leaves(value, path);
  });
}

const [parametersDoc, besideCodeDoc] = doc.split('## Numbers that stand beside their code');

const rows = new Map(
  parametersDoc
    .split('\n')
    .filter((line) => line.startsWith('| `'))
    .map((line) => {
      const cells = line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim());

      return [cells[0].replace(/`/g, ''), cells];
    }),
);

test('every game parameter has a row in docs/evidence/original-numbers.md, and no row is left over', () => {
  const paths = leaves(GameParameters).map(([path]) => path);

  assert.deepEqual(
    paths.filter((path) => !rows.has(path)),
    [],
    'parameters without a row',
  );
  assert.deepEqual(
    [...rows.keys()].filter((path) => !paths.includes(path)),
    [],
    'rows without a parameter',
  );
});

test('the code column is the value in the code', () => {
  for (const [path, value] of leaves(GameParameters)) {
    assert.equal(rows.get(path)?.[1], written(value), path);
  }
});

test('the original column equals the code, or the row says why it does not', () => {
  for (const [path, value] of leaves(GameParameters)) {
    const [, code, original, , note] = rows.get(path);

    assertOriginal(path, code, original, note);
    assert.ok(value !== undefined);
  }
});

test('a number that stands beside its code is there with the value of its row', () => {
  const lines = besideCodeDoc.split('\n').filter((line) => line.startsWith('| `'));

  assert.equal(lines.length, 69);

  for (const line of lines) {
    const [where, code, original, , note] = line
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim());
    const [, file, name] = where.match(/^`([^`]+)` (\w+)/);
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(
      /: BlowPrice|\s/g,
      '',
    );

    assert.ok(
      [':', '='].some((sign) =>
        [',', ';', '}', 'as'].some((end) => source.includes(`${name}${sign}${code}${end}`)),
      ),
      `${where} is ${code}`,
    );
    assertOriginal(where, code, original, note);
  }
});
