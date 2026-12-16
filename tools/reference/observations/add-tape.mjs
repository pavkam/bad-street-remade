// Adds the keys of a recording made by capture.mjs to the two files that hold the recordings.
// Usage: node tools/reference/observations/add-tape.mjs <capture.json>
// Both files are checked for existing keys before either is written, and an existing recording is
// never replaced: the files only gain keys. Format them afterwards with prettier.
import { readFileSync, writeFileSync } from 'node:fs';

const [file] = process.argv.slice(2);

if (file === undefined) {
  console.error('Usage: node tools/reference/observations/add-tape.mjs <capture.json>');
  process.exit(2);
}

const capture = JSON.parse(readFileSync(file, 'utf8'));
const observationsUrl = new URL('../../../tests/replays/observations.json', import.meta.url);
const randomUrl = new URL('../../../tests/replays/random.json', import.meta.url);
const observations = JSON.parse(readFileSync(observationsUrl, 'utf8'));
const random = JSON.parse(readFileSync(randomUrl, 'utf8'));
const additions = [
  ['observations.json', observations.records, capture.records],
  ['random.json', random, capture.random],
];

for (const [name, existing, added] of additions) {
  if (added === undefined || Object.keys(added).length === 0) {
    throw new Error(`${file} has nothing for ${name}`);
  }

  for (const key of Object.keys(added)) {
    if (key in existing) {
      throw new Error(`${name} already has ${key}; nothing was written`);
    }
  }
}

for (const [, existing, added] of additions) {
  Object.assign(existing, added);
}

writeFileSync(observationsUrl, JSON.stringify(observations, null, 2) + '\n');
writeFileSync(randomUrl, JSON.stringify(random, null, 2) + '\n');
console.log(`Added ${Object.keys(capture.records).join(', ')}; run prettier on both files.`);
