import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { decodeSpritePicture, decodeSpritePng, PictureError } from './bitmap.mjs';
import { PicturePacker, picturesModule } from './picture-pack.mjs';

/**
 * The names of every picture below a family's picture folder, as the poses name them
 * (`hopper/stand.bmp`): a picture is a `.bmp` or a `.png` of that name, one of them.
 */
async function pictureFiles(directory) {
  const files = new Map();

  for (const file of (await readdir(directory, { recursive: true })).sort()) {
    const extension = /\.(bmp|png)$/.exec(file)?.[1];

    if (extension !== undefined) {
      const name = `${file
        .slice(0, -extension.length - 1)
        .split(sep)
        .join('/')}.bmp`;

      if (files.has(name)) {
        throw new PictureError(
          join(directory, file),
          `The picture ${name} is there twice (.bmp and .png)`,
        );
      }

      files.set(name, file);
    }
  }

  return files;
}

/**
 * A family's pictures for Node: every bitmap or PNG below its folder, decoded, by the name a pose
 * gives it (a PNG in the sixteen sprite colours is read as the bitmap of its name). The folder is the
 * whole list; adding a picture to it adds it to the family. A picture that does not decode stops with
 * its file name and what is wrong.
 */
export async function readPictureFolder(directory) {
  const files = await pictureFiles(directory);
  const { GAME_RGB } = await import('../dist/game/rendering/video-format.js');

  return Object.fromEntries(
    await Promise.all(
      [...files].map(async ([name, file]) => {
        const path = join(directory, file);
        const bytes = new Uint8Array(await readFile(path));

        return [
          name,
          file.endsWith('.png')
            ? decodeSpritePng(bytes, path, GAME_RGB)
            : decodeSpritePicture(bytes, path),
        ];
      }),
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
