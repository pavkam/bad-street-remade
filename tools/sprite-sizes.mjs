import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';

const WIDTH_OFFSET = 18;
const ROWS_OFFSET = 22;

/**
 * The size of every sprite bitmap under assets/graphics/sprites, read from its header, keyed by
 * its path below that folder. Pose declarations take their drawn width and height from it.
 */
export async function spriteSizes(root) {
  const directory = join(root, 'assets/graphics/sprites');
  const files = (await readdir(directory, { recursive: true }))
    .filter((file) => file.endsWith('.bmp'))
    .map((file) => file.split(sep).join('/'))
    .sort();
  const sizes = {};

  for (const file of files) {
    const header = await readFile(join(directory, file));

    sizes[file] = {
      width: header.readInt32LE(WIDTH_OFFSET),
      rows: Math.abs(header.readInt32LE(ROWS_OFFSET)),
    };
  }

  return sizes;
}
