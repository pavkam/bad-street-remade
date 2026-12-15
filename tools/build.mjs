import { mkdir, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { actorArtwork } from './actor-artwork.mjs';
import { compileStreetPictures } from './panorama-artwork.mjs';
import { compileScore, cueSelectors } from './score-codec.mjs';
import { spriteSizes } from './sprite-sizes.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const inRoot = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

// The browser bundle and the Node tools load the same content, generated here from the authored
// files under assets/: bitmaps are embedded as data URLs, the score and the street pictures as
// modules in dist/data (street pictures) and dist/game/audio (score).
const GENERATED = {
  score: inRoot('dist/game/audio/compiled-score.js'),
  shippedScore: inRoot('dist/game/audio/compiled-score.shipped.js'),
  streetPictures: inRoot('dist/game/rendering/scene/compiled-street-art.js'),
  spriteSizes: inRoot('dist/game/actors/shared/compiled-sprite-sizes.js'),
};

/** Compiles the sources to dist/ so the generators can load the content definitions from there. */
function compileTypeScript() {
  const result = spawnSync(
    process.execPath,
    ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.json'],
    { cwd: root, stdio: 'inherit' },
  );

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

async function writeModule(path, value) {
  await writeFile(path, `export default ${JSON.stringify(value)};\n`);
}

/** Node tools and tests get every cue; the browser bundle only the ones an actor can request. */
async function generateScore() {
  const { SoundCueId } = await import('../dist/game/audio/sound-cues.js');
  const musicDirectory = inRoot('assets/music');
  const unreachableDirectory = inRoot('tests/audio-cues/unreachable-cues');
  const selectors = await cueSelectors(SoundCueId, unreachableDirectory);

  await writeModule(
    GENERATED.score,
    await compileScore(musicDirectory, selectors, unreachableDirectory, {
      shippedOnly: false,
    }),
  );
  await writeModule(
    GENERATED.shippedScore,
    await compileScore(musicDirectory, selectors, unreachableDirectory, {
      shippedOnly: true,
    }),
  );
}

const bundleOptions = {
  bundle: true,
  loader: { '.bmp': 'dataurl' },
  format: 'esm',
  target: 'es2022',
  sourcemap: true,
  logLevel: 'info',
  absWorkingDir: root,
};

await rm(new URL('../dist/', import.meta.url), { recursive: true, force: true });
compileTypeScript();

await mkdir(new URL('../dist/data', import.meta.url), { recursive: true });
// The pose sheets read their pictures' sizes while they load, so these come first.
await mkdir(new URL('../dist/game/actors/shared', import.meta.url), { recursive: true });
await writeModule(GENERATED.spriteSizes, await spriteSizes(root));

const { spriteFiles } = await import('../dist/game/actors/sheets.js');
const spriteArtwork = await actorArtwork(root, spriteFiles);

await mkdir(new URL('../dist/game/audio', import.meta.url), { recursive: true });
await generateScore();
await writeModule(GENERATED.streetPictures, compileStreetPictures());

// The page: the generated modules replace the typed stubs the sources import.
await build({
  ...bundleOptions,
  entryPoints: ['src/game.ts'],
  plugins: [
    spriteArtwork,
    {
      name: 'authored-content',
      setup(builder) {
        builder.onResolve({ filter: /^\.\/compiled-street-art\.js$/ }, () => ({
          path: GENERATED.streetPictures,
        }));
        builder.onResolve({ filter: /compiled-sprite-sizes\.js$/ }, () => ({
          path: GENERATED.spriteSizes,
        }));
        builder.onResolve({ filter: /^\.\/compiled-score\.js$/ }, () => ({
          path: GENERATED.shippedScore,
        }));
      },
    },
  ],
  outfile: 'dist/browser-bundle.js',
});

// The resource module, which Node tools import as well. Both outputs embed the same bitmaps;
// only the game bundle is loaded by the page.
await build({
  ...bundleOptions,
  entryPoints: ['src/resources.ts'],
  plugins: [spriteArtwork],
  external: ['./game/actors/sheets.js', './game/encoding.js'],
  outfile: 'dist/resources.js',
});
