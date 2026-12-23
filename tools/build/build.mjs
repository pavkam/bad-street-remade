import { copyFile, cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { PictureError } from './indexed-png.mjs';
import { keepImportsExceptPictures, pngImport } from './png-import.mjs';
import { bundleOptions, bundlePage, GENERATED, inRoot, root } from './page-bundle.mjs';
import { pictureFolder } from './picture-folder.mjs';
import { pictureModule } from './picture-pack.mjs';
import { recordings } from './recordings.mjs';
import { shippedArtwork } from './shipped-artwork.mjs';
import { spriteSizes } from './sprite-sizes.mjs';

// The browser bundle and the Node tools load the same content, generated here from the authored files under
// assets/: the bitmaps are decoded here, once (tools/build/shipped-artwork.mjs).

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

/**
 * The sources that import pictures (the HUD and the streets)
 * get the pictures put inside them, in dist/, where Node loads them; the browser bundle imports them itself.
 */
async function putPicturesIn() {
  const importing = readdirSync(inRoot('src'), { recursive: true })
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.d.ts'))
    .map((file) => `src/${file}`)
    .filter((file) => /\.png['"]|badstr:pictures:/.test(readFileSync(inRoot(file), 'utf8')));

  const { metafile } = await build({
    ...bundleOptions,
    metafile: true,
    entryPoints: importing,
    plugins: [pngImport, pictureFolder(), keepImportsExceptPictures],
    outdir: 'dist',
    outbase: 'src',
    allowOverwrite: true,
  });

  // Imported paths are the source of truth for the HUD artwork.
  const folder = 'assets/graphics/hud';

  for (const file of readdirSync(inRoot(folder), { recursive: true })) {
    const path = `${folder}/${file.replaceAll('\\', '/')}`;

    if (path.endsWith('.png') && !(path in metafile.inputs)) {
      throw new PictureError(path, 'Neither the status panel nor a unit imports this picture');
    }
  }
}

async function writeModule(path, value) {
  await writeFile(path, `export default ${JSON.stringify(value)};\n`);
}

await rm(new URL('../../dist/', import.meta.url), { recursive: true, force: true });
compileTypeScript();
// A comparison can copy dist/ away from the checkout. Keep badstr/* imports local to that build.
await writeFile(
  inRoot('dist/package.json'),
  JSON.stringify({ name: 'badstr', private: true, type: 'module', exports: { './*': './*' } }),
);
await copyFile(inRoot('assets/fonts/press-start-2p-latin.woff2'), inRoot('dist/arcade.woff2'));
await copyFile(inRoot('assets/fonts/OFL.txt'), inRoot('dist/OFL.txt'));
// The page's icons and the picture other sites show for it.
await cp(inRoot('assets/page'), inRoot('dist/page'), { recursive: true });
await writeModule(
  GENERATED.font,
  'data:font/woff2;base64,' +
    readFileSync(inRoot('assets/fonts/press-start-2p-latin.woff2')).toString('base64'),
);
await writeModule(GENERATED.sounds, recordings());
await putPicturesIn();

await mkdir(new URL('../../dist/data', import.meta.url), { recursive: true });
// The pose sheets read their pictures' sizes while they load, so these come first.
await mkdir(new URL('../../dist/units/shared', import.meta.url), { recursive: true });
await writeModule(GENERATED.spriteSizes, await spriteSizes(root));

const { spriteFiles } = await import('../../dist/units/families.js');

// Node and the browser import the same generated artwork.
await writeFile(GENERATED.artwork, pictureModule(await shippedArtwork(root, spriteFiles)));

await bundlePage({
  entry: 'src/browser-game.ts',
  outfile: 'dist/browser-bundle.js',
});

// The examples are not part of the game: each is transpiled beside the others in dist/examples, where
// the tests load them. They name the game as `badstr/...` (package.json "exports" sends that
// to dist), so one copy of every game module serves the game, the tests and an example's page.
await build({
  ...bundleOptions,
  plugins: [pngImport, pictureFolder(), keepImportsExceptPictures],
  entryPoints: readdirSync(new URL('../../examples/', import.meta.url), { recursive: true })
    .filter((file) => file.endsWith('.ts'))
    .map((file) => `examples/${file}`),
  outdir: 'dist/examples',
  outbase: 'examples',
});
