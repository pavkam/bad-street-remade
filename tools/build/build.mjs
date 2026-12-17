import { mkdir, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { build } from 'esbuild';
import { compilePalette } from './game-palette.mjs';
import { streetLengths } from './panorama-artwork.mjs';
import { compileScore, cueNames } from './score-codec.mjs';
import {
  authoredContent,
  bundleOptions,
  bundlePage,
  GENERATED,
  inRoot,
  root,
} from './page-bundle.mjs';
import { shippedArtworkPlugin } from './shipped-artwork.mjs';
import { spriteSizes } from './sprite-sizes.mjs';

// The browser bundle and the Node tools load the same content, generated here from the authored
// files under assets/: the bitmaps are decoded here, once (tools/build/shipped-artwork.mjs), the score
// and the street pictures become modules in dist/game (street pictures) and dist/game/audio (score).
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
  const { SoundCueId } = await import('../../dist/game/audio/sound-cues.js');
  const musicDirectory = inRoot('assets/music');
  const unreachableDirectory = inRoot('tests/audio-cues/unreachable-cues');
  const names = cueNames(SoundCueId);

  await writeModule(
    GENERATED.score,
    await compileScore(musicDirectory, names, unreachableDirectory, {
      shippedOnly: false,
    }),
  );
  await writeModule(
    GENERATED.shippedScore,
    await compileScore(musicDirectory, names, unreachableDirectory, {
      shippedOnly: true,
    }),
  );
}

await rm(new URL('../../dist/', import.meta.url), { recursive: true, force: true });
compileTypeScript();

await mkdir(new URL('../../dist/data', import.meta.url), { recursive: true });
await writeModule(GENERATED.palette, await compilePalette(root));
// The pose sheets read their pictures' sizes while they load, so these come first.
await mkdir(new URL('../../dist/game/actors/shared', import.meta.url), { recursive: true });
await writeModule(GENERATED.spriteSizes, await spriteSizes(root));

const { spriteFiles } = await import('../../dist/game/actors/families.js');

await mkdir(new URL('../../dist/game/audio', import.meta.url), { recursive: true });
await generateScore();
await writeModule(GENERATED.streetLengths, streetLengths());

// The page: the generated modules replace the typed stubs the sources import.
await bundlePage({ entry: 'src/game.ts', outfile: 'dist/browser-bundle.js', spriteFiles });

// The resource module, which Node tools import as well. Both outputs hold the same decoded
// pictures; only the game bundle is loaded by the page.
await build({
  ...bundleOptions,
  entryPoints: ['src/resources.ts'],
  plugins: [shippedArtworkPlugin(root, spriteFiles), authoredContent],
  outfile: 'dist/resources.js',
});

// The examples are not part of the game: each is transpiled beside the others in dist/examples, where
// the tests load them. They name the game as `badstr/game/...` (package.json "exports" sends that
// to dist), so one copy of every game module serves the game, the tests and an example's page.
await build({
  ...bundleOptions,
  bundle: false,
  entryPoints: readdirSync(new URL('../../examples/', import.meta.url), { recursive: true })
    .filter((file) => file.endsWith('.ts'))
    .map((file) => `examples/${file}`),
  outdir: 'dist/examples',
  outbase: 'examples',
});
