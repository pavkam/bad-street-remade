import { parseArgs } from 'node:util';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyArchive } from '../reference/archive.mjs';

// The steps of `npm run verify:reference` that need only a prepared checkout of the tag, alone: the
// street camera, the street hit cues, the recorded screens and keyboard, both cue recordings. It builds this tree and takes
// about a minute. The archive is made once with `npm run prepare:archive -- <directory>`.
const root = fileURLToPath(new URL('../../', import.meta.url));
const { values } = parseArgs({ options: { archive: { type: 'string' } } });

if (values.archive === undefined) {
  console.error('Usage: npm run verify:archive -- --archive <prepared archive>');
  process.exit(2);
}

execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });
verifyArchive(resolve(values.archive), root);
