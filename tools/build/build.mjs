import { mkdir, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { build } from 'esbuild';
import { streetLengths } from './panorama-artwork.mjs';
import { bundleOptions, bundlePage, GENERATED, inRoot, root } from './page-bundle.mjs';
import { shippedArtworkPlugin } from './shipped-artwork.mjs';
import { spriteSizes } from './sprite-sizes.mjs';

// The browser bundle and the Node tools load the same content, generated here from the authored
// files under assets/: the bitmaps are decoded here, once (tools/build/shipped-artwork.mjs), and the
// lengths of the street pictures become a module in dist/streets.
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

await rm(new URL('../../dist/', import.meta.url), { recursive: true, force: true });
compileTypeScript();

await mkdir(new URL('../../dist/data', import.meta.url), { recursive: true });
// The pose sheets read their pictures' sizes while they load, so these come first.
await mkdir(new URL('../../dist/actors/shared', import.meta.url), { recursive: true });
await writeModule(GENERATED.spriteSizes, await spriteSizes(root));

const { spriteFiles } = await import('../../dist/actors/families.js');

await writeModule(GENERATED.streetLengths, await streetLengths());

// The page: the generated modules replace the typed stubs the sources import.
await bundlePage({ entry: 'src/page.ts', outfile: 'dist/browser-bundle.js', spriteFiles });

// The artwork module again, for Node tools and tests: it holds the decoded pictures
// (BUNDLED_ARTWORK) and takes every other module from dist/ beside it, so a test that replaces a
// method of one of the game's classes changes the class the page's game runs. Only the game
// bundle above is loaded by the page.
const siblingModules = {
  name: 'sibling-modules',
  setup(builder) {
    builder.onResolve({ filter: /^\.\.?\// }, (args) =>
      args.kind === 'entry-point' ? undefined : { path: args.path, external: true },
    );
  },
};

await build({
  ...bundleOptions,
  entryPoints: ['src/rendering/artwork.ts'],
  plugins: [siblingModules, shippedArtworkPlugin(root, spriteFiles)],
  outfile: 'dist/rendering/artwork.js',
});

// The examples are not part of the game: each is transpiled beside the others in dist/examples, where
// the tests load them. They name the game as `badstr/...` (package.json "exports" sends that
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
