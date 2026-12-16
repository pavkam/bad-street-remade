// Runs node's test runner on the given files or globs, several files at once: the cores of this machine
// minus two, so that it stays usable. Every script of package.json that runs tests goes through here, and
// so does `npm run verify`.
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';

const SPARE_CORES = 2;

/** How many test files run at once. */
export const testFilesAtOnce = () =>
  `--test-concurrency=${Math.max(1, availableParallelism() - SPARE_CORES)}`;

if (import.meta.url === `file://${process.argv[1]}`) {
  const child = spawn('node', ['--test', testFilesAtOnce(), ...process.argv.slice(2)], {
    stdio: 'inherit',
  });

  child.on('close', (code) => {
    process.exitCode = code ?? 1;
  });
}
