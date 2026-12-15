import { spawn } from 'node:child_process';

// The checks `npm run verify` makes, run together: the build comes first because the tests import
// dist, and then the type check, lint, format check and test files run side by side. Each check's
// output is shown whole, in the order below, and the exit code is nonzero when any check failed.
const checks = [
  { name: 'types', command: 'npx', args: ['tsc', '-p', 'tsconfig.json', '--noEmit'] },
  { name: 'lint', command: 'npx', args: ['eslint', '.', '--max-warnings', '0'] },
  { name: 'format', command: 'npx', args: ['prettier', '--check', '.'] },
  { name: 'tests', command: 'node', args: ['--test', 'tests/*.test.mjs'] },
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

const build = await run({ name: 'build', command: 'node', args: ['tools/build.mjs'] });

process.stdout.write(build.output);

if (build.code !== 0) {
  // exitCode rather than exit(): exit() drops stdout still queued for a pipe.
  process.exitCode = build.code ?? 1;
} else {
  await runChecks();
}

async function runChecks() {
  const results = await Promise.all(checks.map(run));
  let failed = false;

  for (const { name, code, seconds, output } of results) {
    process.stdout.write(
      `\n=== ${name}: ${code === 0 ? 'passed' : 'FAILED'} in ${seconds.toFixed(1)} s ===\n`,
    );
    process.stdout.write(output);
    failed ||= code !== 0;
  }

  process.exitCode = failed ? 1 : 0;
}
