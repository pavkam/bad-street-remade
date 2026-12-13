import { mkdir, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));

await rm(new URL('../dist/', import.meta.url), { recursive: true, force: true });
const result = spawnSync(
  process.execPath,
  ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.json'],
  { cwd: root, stdio: 'inherit' },
);

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

const bundle = await build({
  entryPoints: ['src/game.ts'],
  bundle: true,
  loader: { '.bmp': 'dataurl' },
  format: 'esm',
  target: 'es2022',
  sourcemap: true,
  outfile: 'dist/browser-bundle.js',
  metafile: true,
  logLevel: 'info',
  absWorkingDir: root,
});

// Keep the shared resource module importable by Node tools as well as the browser.
// Both outputs embed the same BMP sources; only the game bundle is loaded by the page.
await build({
  entryPoints: ['src/resources.ts'],
  bundle: true,
  loader: { '.bmp': 'dataurl' },
  external: ['./data/artwork.js', './game/encoding.js'],
  format: 'esm',
  target: 'es2022',
  sourcemap: true,
  outfile: 'dist/resources.js',
  logLevel: 'info',
  absWorkingDir: root,
});

await mkdir(new URL('../.analysis/', import.meta.url), { recursive: true });
await writeFile(
  new URL('../.analysis/browser-bundle-inputs.json', import.meta.url),
  `${JSON.stringify(bundle.metafile, null, 2)}\n`,
);

// Bitmap imports are embedded in the bundle; there are no separately fetched artwork banks.
