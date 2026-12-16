// The picture comparison: the replays that also compose the pictures, in both graphics profiles, against
// the original's picture digests (BADSTR_PICTURES=1; tests/replays/picture-mode.mjs). `npm run check:pictures`
// runs it, after a build; it is for changes of src/game/rendering, assets and poses, not for every edit
// (the rules check, `npm run check:rules`, is). The files are the tests that import picture-mode.mjs
// or the gameplay suite, found here, so a new replay that offers pictures joins without a list to keep.
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { testFilesAtOnce } from './test-files.mjs';

const files = readdirSync('tests')
  .filter((name) => name.endsWith('.test.mjs'))
  .filter((name) =>
    /picture-mode\.mjs|gameplay-suite\.mjs/.test(readFileSync(`tests/${name}`, 'utf8')),
  )
  .map((name) => `tests/${name}`);

const child = spawn('node', ['--test', testFilesAtOnce(), ...files], {
  stdio: 'inherit',
  env: { ...process.env, BADSTR_PICTURES: '1' },
});

child.on('close', (code) => {
  process.exitCode = code ?? 1;
});
