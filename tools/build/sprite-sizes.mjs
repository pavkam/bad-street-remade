import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { decodeIndexedPng } from './indexed-png.mjs';

/**
 * The size of every sprite bitmap under assets/graphics/sprites, keyed by its picture's name (its path below that
 * folder, without the file ending). The shipped pose sheets take their drawn width and height from it while they load, which
 * is before the artwork (whose build needs the sheets' list of pictures) can exist.
 */
export async function spriteSizes(root) {
  const directory = join(root, 'assets/graphics/sprites');
  const files = (await readdir(directory, { recursive: true }))
    .filter((file) => file.endsWith('.png'))
    .map((file) => file.split(sep).join('/'))
    .sort();
  const sizes = {};

  for (const file of files) {
    const { width, height } = decodeIndexedPng(
      new Uint8Array(await readFile(join(directory, file))),
      `assets/graphics/sprites/${file}`,
    );

    sizes[file.replace(/\.png$/, '')] = { width, rows: height };
  }

  return sizes;
}
