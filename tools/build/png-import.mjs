import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { decodeIndexedPng } from './indexed-png.mjs';

/**
 * The esbuild plugin that lets a source import a picture file: `import greyStoops from
 * '../../assets/graphics/panoramas/grey-stoops.png'` is the picture (`PanoramaPicture`): its name (the
 * file's), size, the number of each pixel and the colours the numbers have. The file is decoded when the
 * game is built, and a file that is not a valid indexed picture stops the build with its name.
 */
export const pngImport = {
  name: 'png-import',
  setup(builder) {
    builder.onLoad({ filter: /\.png$/ }, async ({ path }) => {
      const filename = basename(path);
      const { width, height, pixels, palette } = decodeIndexedPng(
        new Uint8Array(await readFile(path)),
        filename,
      );
      const numbers = Buffer.from(pixels).toString('base64');

      return {
        loader: 'js',
        contents: [
          `const text = atob('${numbers}');`,
          'const pixels = Uint8Array.from(text, (character) => character.charCodeAt(0));',
          `export default { name: '${filename.replace(/\.png$/, '')}', width: ${String(width)}, height: ${String(height)}, pixels, colours: ${JSON.stringify(palette)} };`,
        ].join('\n'),
      };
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
