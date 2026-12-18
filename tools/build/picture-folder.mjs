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

/** A page imports the complete family directly from `badstr:pictures:<name>`. */
export function pictureFolder(name, directory) {
  const module = `badstr:pictures:${name}`;

  return {
    name: `pictures-${name}`,
    setup(builder) {
      builder.onResolve({ filter: /^badstr:pictures:/ }, ({ path }) =>
        path === module ? { path, namespace: module } : undefined,
      );
      builder.onLoad({ filter: /.*/, namespace: module }, async () => ({
        resolveDir: import.meta.dirname,
        contents: pictureModule(await readPictureFolder(directory)),
      }));
    },
  };
}
