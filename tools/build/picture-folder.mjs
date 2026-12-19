import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { decodeIndexedPng, PictureError } from './indexed-png.mjs';
import { pictureModule, pictureOf } from './picture-pack.mjs';

/**
 * The names of every picture below a family's picture folder, as the poses name them
 * (`hopper/stand` is the file `hopper/stand.png`).
 */
async function pictureFiles(directory) {
  const files = new Map();

  for (const file of (await readdir(directory, { recursive: true })).sort()) {
    if (file.endsWith('.bmp')) {
      throw new PictureError(
        join(directory, file),
        'A picture is an indexed PNG (tools/README.md)',
      );
    }

    if (file.endsWith('.png')) {
      files.set(file.slice(0, -'.png'.length).split(sep).join('/'), file);
    }
  }

  return files;
}

/** Read a family's pictures by pose name for both Node and the page. */
export async function readPictureFolder(directory) {
  const files = await pictureFiles(directory);
  const { image } = await import('badstr/rendering/index.js');

  return Object.fromEntries(
    await Promise.all(
      [...files].map(async ([name, file]) => {
        const path = join(directory, file);
        return [name, image(pictureOf(decodeIndexedPng(await readFile(path), path)))];
      }),
    ),
  );
}

/** A unit imports `badstr:pictures:./pictures` relative to its own file. A page may also name a folder. */
export function pictureFolder(name, directory) {
  const prefix = 'badstr:pictures:';
  const namespace = name === undefined ? 'unit-pictures' : prefix + name;

  return {
    name: namespace,
    setup(builder) {
      builder.onResolve({ filter: /^badstr:pictures:/ }, ({ path, resolveDir }) => {
        const folder = path.slice(prefix.length);

        if (name === undefined) {
          return folder.startsWith('./') || folder.startsWith('../')
            ? { path: join(resolveDir, folder), namespace }
            : undefined;
        }

        return folder === name ? { path: directory, namespace } : undefined;
      });
      builder.onLoad({ filter: /.*/, namespace }, async ({ path }) => ({
        resolveDir: import.meta.dirname,
        contents: pictureModule(await readPictureFolder(path)),
      }));
    },
  };
}
