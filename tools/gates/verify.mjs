import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { testFilesAtOnce } from './test-files.mjs';

// The checks `npm run verify` makes, run together: the build comes first because the tests import
// dist, and then the type check, lint, format check and test files run side by side. Each check's
// output is shown whole, in the order below, and the exit code is nonzero when any check failed.
// The whole output is also written to a file in the system temp folder, whose path is printed when a
// check failed. The folder `dist` is fingerprinted after the build and again after the checks: the
// tests import it, so a build of this checkout by anything else during the run would make a
// failure meaningless, and verify says so.
const checks = [
  { name: 'types', command: 'npx', args: ['tsc', '-p', 'tsconfig.json', '--noEmit'] },
  { name: 'types (examples)', command: 'npx', args: ['tsc', '-p', 'examples/tsconfig.json'] },
  { name: 'lint', command: 'npx', args: ['eslint', '.', '--max-warnings', '0'] },
  { name: 'format', command: 'npx', args: ['prettier', '--check', '.'] },
  {
    name: 'tests',
    command: 'node',
    args: ['--test', testFilesAtOnce(), 'tests/*.test.mjs', 'tests/gameplay/*.test.mjs'],
  },
];

/** Run one command to the end and collect its output. */
function run({ name, command, args }) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const chunks = [];

    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.stderr.on('data', (chunk) => chunks.push(chunk));
    child.on('close', (code) =>
      resolve({
        name,
        code,
        seconds: (Date.now() - started) / 1000,
        output: Buffer.concat(chunks),
      }),
    );
  });
}

/** One hash over the names and contents of every file under `directory`. */
function fingerprint(directory) {
  const hash = createHash('sha256');
  const visit = (path) => {
    for (const entry of readdirSync(path, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const child = join(path, entry.name);

      if (entry.isDirectory()) {
        visit(child);
      } else {
        hash.update(child).update('\0').update(readFileSync(child)).update('\0');
      }
    }
  };

  visit(directory);

  return hash.digest('hex');
}

const logPath = join(tmpdir(), `badstr-verify-${Date.now()}.log`);
const log = [];

/** Print to the terminal and keep the same text for the log file. */
function emit(text) {
  process.stdout.write(text);
  log.push(text);
}

const build = await run({ name: 'build', command: 'node', args: ['tools/build/build.mjs'] });

emit(build.output.toString());
const builtDist = build.code === 0 ? fingerprint('dist') : '';

if (build.code !== 0) {
  // exitCode rather than exit(): exit() drops stdout still queued for a pipe.
  emit(`\nThe full output of this run is in ${logPath}\n`);
  writeFileSync(logPath, log.join(''));
  process.exitCode = build.code ?? 1;
} else {
  await runChecks();
}

async function runChecks() {
  const results = await Promise.all(checks.map(run));
  let failed = false;

  for (const { name, code, seconds, output } of results) {
    emit(`\n=== ${name}: ${code === 0 ? 'passed' : 'FAILED'} in ${seconds.toFixed(1)} s ===\n`);
    emit(output.toString());
    failed ||= code !== 0;
  }

  if (fingerprint('dist') !== builtDist) {
    emit(
      '\nFAILED: something else rebuilt this folder (dist) during the run, so the test results are not of one build.\n',
    );
    failed = true;
  }

  if (failed) {
    emit(`\nThe full output of this run is in ${logPath}\n`);
  }

  writeFileSync(logPath, log.join(''));
  process.exitCode = failed ? 1 : 0;
}
