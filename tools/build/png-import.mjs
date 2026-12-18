import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { decodeIndexedPng } from './indexed-png.mjs';
import { pictureModule, pictureOf } from './picture-pack.mjs';

/** A panorama import gives the street a named picture ready to draw. */
export const pngImport = {
  name: 'png-import',
  setup(builder) {
    builder.onLoad({ filter: /\.png$/ }, async ({ path }) => {
      const picture = decodeIndexedPng(await readFile(path), basename(path));

      return { contents: pictureModule({ name: basename(path, '.png'), ...pictureOf(picture) }) };
    });
  },
};

/**
 * Compiles sources for Node: each file keeps its imports as written (the other modules are in dist/ beside
 * it) and only the pictures it imports are put inside it.
 */
export const keepImportsExceptPictures = {
  name: 'keep-imports-except-pictures',
  setup(builder) {
    builder.onResolve({ filter: /.*/ }, (args) => {
      if (args.kind === 'entry-point' || args.path.endsWith('.png')) {
        return undefined;
      }

      return { path: args.path, external: true };
    });
  },
};
