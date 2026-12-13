import { mkdir, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { actorArtwork } from './actor-artwork.mjs';
import { compileStreetPictures } from './panorama-artwork.mjs';
import { compileScore } from './score-codec.mjs';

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

const { spriteFiles } = await import('../dist/data/actor-poses.js');
const spriteArtwork = await actorArtwork(root, spriteFiles);
const scoreModule = fileURLToPath(new URL('../dist/data/compiled-score.js', import.meta.url));
const score = await compileScore(fileURLToPath(new URL('../assets/music', import.meta.url)));

await mkdir(new URL('../dist/data', import.meta.url), { recursive: true });
await writeFile(scoreModule, `export default ${JSON.stringify(score)};\n`);
const streetModule = fileURLToPath(new URL('../dist/data/compiled-street-art.js', import.meta.url));

await writeFile(streetModule, `export default ${JSON.stringify(compileStreetPictures())};\n`);

await build({
  entryPoints: ['src/game.ts'],
  plugins: [
    spriteArtwork,
    {
      name: 'authored-content',
      setup(builder) {
        builder.onResolve({ filter: /^\.\/compiled-street-art\.js$/ }, () => ({
          path: streetModule,
        }));
        builder.onResolve({ filter: /^\.\/compiled-score\.js$/ }, () => ({ path: scoreModule }));
      },
    },
  ],
  bundle: true,
  loader: { '.bmp': 'dataurl' },
  format: 'esm',
  target: 'es2022',
  sourcemap: true,
  outfile: 'dist/browser-bundle.js',
  logLevel: 'info',
  absWorkingDir: root,
});

// Keep the shared resource module importable by Node tools as well as the browser.
// Both outputs embed the same BMP sources; only the game bundle is loaded by the page.
await build({
  entryPoints: ['src/resources.ts'],
  plugins: [spriteArtwork],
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
