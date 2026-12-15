import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { decodeSpritePicture } from './bitmap.mjs';
import { PicturePacker, picturesModule } from './picture-pack.mjs';

/** The names of every bitmap below a family's picture folder, as the poses name them (`hopper/stand.bmp`). */
async function pictureNames(directory) {
  return (await readdir(directory, { recursive: true }))
    .filter((file) => file.endsWith('.bmp'))
    .map((file) => file.split(sep).join('/'))
    .sort();
}

/**
 * A family's pictures for Node: every bitmap below its folder, decoded, by the name a pose gives it.
 * The folder is the whole list; adding a picture to it adds it to the family. A picture that does
 * not decode stops with its file name and what is wrong.
 */
export async function readPictureFolder(directory) {
  const names = await pictureNames(directory);

  return Object.fromEntries(
    await Promise.all(
      names.map(async (name) => [
        name,
        decodeSpritePicture(
          new Uint8Array(await readFile(join(directory, name))),
          join(directory, name),
        ),
      ]),
    ),
  );
}

/**
 * An esbuild plugin that gives the page a family's pictures: `import pictures from
 * 'badstr:pictures:<name>'` is every bitmap below `directory`, decoded when the page is built, as
 * `pictureRecord` in src/resources.ts reads them (found by looking in the folder: no list to edit).
 */
export function pictureFolder(name, directory) {
  return picturesModule(`badstr:pictures:${name}`, async () => {
    const packer = new PicturePacker();
    const pictures = Object.fromEntries(
      Object.entries(await readPictureFolder(directory)).map(([file, bitmap]) => [
        file,
        packer.add(bitmap),
      ]),
    );
    const { data, palettes } = packer.finish();

    return { data, fields: { palettes, pictures } };
  });
}
