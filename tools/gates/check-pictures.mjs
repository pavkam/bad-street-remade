// The pictures of the screens and the camera routes against the original's picture digests
// (BADSTR_PICTURES=1; tests/replays/picture-mode.mjs): every test that imports picture-mode.mjs. The
// pictures of the gameplay tapes are not held to the original: compare them with the build before a
// change (tools/gates/compare-pictures.mjs).
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { testFilesAtOnce } from './test-files.mjs';

const files = readdirSync('tests')
  .filter((name) => name.endsWith('.test.mjs'))
  .filter((name) => /picture-mode\.mjs/.test(readFileSync(`tests/${name}`, 'utf8')))
  .map((name) => `tests/${name}`);

const child = spawn('node', ['--test', testFilesAtOnce(), ...files], {
  stdio: 'inherit',
  env: { ...process.env, BADSTR_PICTURES: '1' },
});

child.on('close', (code) => {
  process.exitCode = code ?? 1;
});
