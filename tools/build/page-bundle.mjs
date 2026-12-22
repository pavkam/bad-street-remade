import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { pngImport } from './png-import.mjs';
import { pictureFolder } from './picture-folder.mjs';

export const root = fileURLToPath(new URL('../..', import.meta.url));
export const inRoot = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

/** The modules the build generates under dist/ and the page imports in place of the typed stubs. */
export const GENERATED = {
  font: inRoot('dist/compiled-font.js'),
  artwork: inRoot('dist/compiled-artwork.js'),
  sounds: inRoot('dist/compiled-sounds.js'),
  spriteSizes: inRoot('dist/units/shared/compiled-sprite-sizes.js'),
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
    builder.onResolve({ filter: /compiled-font\.js$/ }, () => ({ path: GENERATED.font }));
    builder.onResolve({ filter: /compiled-artwork\.js$/ }, () => ({
      path: GENERATED.artwork,
    }));
    builder.onResolve({ filter: /compiled-sounds\.js$/ }, () => ({ path: GENERATED.sounds }));
    builder.onResolve({ filter: /compiled-sprite-sizes\.js$/ }, () => ({
      path: GENERATED.spriteSizes,
    }));
  },
};

/**
 * Bundles a page's entry module (a TypeScript file; the game it names as `badstr/...` is the built one in dist/) into one browser module: the
 * shipped artwork, and the pictures of each family folder, `{ name: directory }`, as
 * `import pictures from 'badstr:pictures:<name>'`. Needs the generated modules of `npm run build`.
 */
export async function bundlePage({ entry, outfile, pictureFolders = {} }) {
  await build({
    ...bundleOptions,
    entryPoints: [entry],
    // Generated PNG imports and the page must use the same image factory.
    alias: entry.startsWith('src/')
      ? { 'badstr/rendering/index.js': inRoot('src/rendering/index.ts') }
      : {},
    plugins: [
      pngImport,
      pictureFolder(),
      ...Object.entries(pictureFolders).map(([name, directory]) => pictureFolder(name, directory)),
      authoredContent,
    ],
    outfile,
  });
}
