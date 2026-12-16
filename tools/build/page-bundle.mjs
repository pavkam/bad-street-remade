import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { pictureFolder } from './picture-folder.mjs';
import { shippedArtworkPlugin } from './shipped-artwork.mjs';
import { soundFolder } from './sound-folder.mjs';

export const root = fileURLToPath(new URL('../..', import.meta.url));
export const inRoot = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

/** The modules the build generates under dist/ and the page imports in place of the typed stubs. */
export const GENERATED = {
  score: inRoot('dist/game/audio/compiled-score.js'),
  shippedScore: inRoot('dist/game/audio/compiled-score.shipped.js'),
  streetLengths: inRoot('dist/game/rendering/scene/compiled-street-lengths.js'),
  spriteSizes: inRoot('dist/game/actors/shared/compiled-sprite-sizes.js'),
  palette: inRoot('dist/game/rendering/compiled-palette.js'),
};

export const bundleOptions = {
  bundle: true,
  format: 'esm',
  target: 'es2022',
  sourcemap: true,
  logLevel: 'info',
  absWorkingDir: root,
};

/** The esbuild plugin that serves the generated modules (`GENERATED`) where the sources import their typed stubs. */
export const authoredContent = {
  name: 'authored-content',
  setup(builder) {
    builder.onResolve({ filter: /^\.\/compiled-street-lengths\.js$/ }, () => ({
      path: GENERATED.streetLengths,
    }));
    builder.onResolve({ filter: /^\.\.?\/(?:.*\/)?compiled-palette\.js$/ }, () => ({
      path: GENERATED.palette,
    }));
    builder.onResolve({ filter: /compiled-sprite-sizes\.js$/ }, () => ({
      path: GENERATED.spriteSizes,
    }));
    builder.onResolve({ filter: /^\.\.?\/(?:.*\/)?compiled-score\.js$/ }, () => ({
      path: GENERATED.shippedScore,
    }));
  },
};

/**
 * Bundles a page's entry module (a TypeScript file; the game it names as `badstr/...` is the built one in dist/) into one browser module: the
 * shipped artwork and score, and the pictures of each family folder, `{ name: directory }`, as
 * `import pictures from 'badstr:pictures:<name>'`, and the sounds of each, `soundFolders`, as
 * `import sounds from 'badstr:sounds:<name>'`. Needs the generated modules of `npm run build`.
 */
export async function bundlePage({
  entry,
  outfile,
  pictureFolders = {},
  soundFolders = {},
  spriteFiles,
}) {
  await build({
    ...bundleOptions,
    entryPoints: [entry],
    plugins: [
      shippedArtworkPlugin(root, spriteFiles),
      ...Object.entries(pictureFolders).map(([name, directory]) => pictureFolder(name, directory)),
      ...Object.entries(soundFolders).map(([name, directory]) => soundFolder(name, directory)),
      authoredContent,
    ],
    outfile,
  });
}
