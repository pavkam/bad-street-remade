import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { decodeIndexedPng, PictureError } from './indexed-png.mjs';
import { pictureModule, pictureOf } from './picture-pack.mjs';

/** PNG imports give streets, units and the HUD named pictures ready to draw. */
export const pngImport = {
  name: 'png-import',
  setup(builder) {
    builder.onLoad({ filter: /\.png$/ }, async ({ path }) => {
      const picture = decodeIndexedPng(await readFile(path), path);

      // Transparent pixels would leave the previous frame visible on the reusable screen.
      if (
        path.endsWith(join('assets', 'graphics', 'hud', 'background.png')) &&
        picture.transparent !== undefined &&
        picture.pixels.includes(picture.transparent)
      ) {
        throw new PictureError(path, 'The status panel background must be opaque');
      }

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
