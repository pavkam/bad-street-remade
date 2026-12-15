import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';

/** The names of every bitmap below a family's picture folder, as the poses name them (`hopper/stand.bmp`). */
async function pictureNames(directory) {
  return (await readdir(directory, { recursive: true }))
    .filter((file) => file.endsWith('.bmp'))
    .map((file) => file.split(sep).join('/'))
    .sort();
}

/**
 * A family's pictures for Node: every bitmap below its folder, by the name a pose gives it. The
 * folder is the whole list; adding a picture to it adds it to the family.
 */
export async function readPictureFolder(directory) {
  const names = await pictureNames(directory);

  return Object.fromEntries(
    await Promise.all(
      names.map(async (name) => [name, new Uint8Array(await readFile(join(directory, name)))]),
    ),
  );
}

/**
 * An esbuild plugin that gives the page a family's pictures: `import pictures from
 * 'badstr:pictures:<name>'` is every bitmap below `directory`, embedded as data URLs by pose name,
 * found by looking in the folder (no list to edit). `embeddedPictures` in src/resources.ts turns
 * them back into bytes for the family's `pictures`.
 */
export function pictureFolder(name, directory) {
  const module = `badstr:pictures:${name}`;

  return {
    name: `pictures-${name}`,
    setup(builder) {
      builder.onResolve({ filter: new RegExp(`^${module}$`) }, () => ({
        path: name,
        namespace: 'family-pictures',
      }));
      builder.onLoad({ filter: /.*/, namespace: 'family-pictures' }, async () => {
        const names = await pictureNames(directory);
        const imports = names.map(
          (file, index) => `import image${index} from ${JSON.stringify(`./${file}`)};`,
        );
        const entries = names.map((file, index) => `${JSON.stringify(file)}: image${index}`);

        return {
          contents: [...imports, `export default {${entries.join(',')}};`].join('\n'),
          resolveDir: directory,
          loader: 'js',
        };
      });
    },
  };
}
