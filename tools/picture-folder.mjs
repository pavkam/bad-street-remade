import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkGameColours, gamePalette } from './game-palette.mjs';
import { decodeIndexedPng, PictureError } from './indexed-png.mjs';
import { PicturePacker, picturesModule } from './picture-pack.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

/**
 * The names of every picture below a family's picture folder, as the poses name them
 * (`hopper/stand.bmp` is the file `hopper/stand.png`: a picture's name keeps the extension the
 * shipped pictures had).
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
      files.set(`${file.slice(0, -'.png'.length).split(sep).join('/')}.bmp`, file);
    }
  }

  return files;
}

/**
 * A family's pictures for Node: every PNG below its folder, decoded, by the name a pose gives it.
 * The folder is the whole list; adding a picture to it adds it to the family. A picture that does
 * not decode, or does not draw with the game's palette, stops with its file name and what is wrong.
 */
export async function readPictureFolder(directory) {
  const [files, palette] = await Promise.all([pictureFiles(directory), gamePalette(root)]);

  return Object.fromEntries(
    await Promise.all(
      [...files].map(async ([name, file]) => {
        const path = join(directory, file);
        const picture = decodeIndexedPng(new Uint8Array(await readFile(path)), path);

        checkGameColours(picture, path, palette);

        return [
          name,
          {
            width: picture.width,
            height: picture.height,
            pixels: picture.pixels,
            palette: picture.palette,
          },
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
