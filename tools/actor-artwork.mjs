import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { join, sep } from 'node:path';

// Both the shipped page and Node load the artwork named by the same pose declarations.
export async function actorArtwork(root, files) {
  const directory = join(root, 'assets/graphics/sprites');
  const actual = (await readdir(directory, { recursive: true }))
    .filter((file) => file.endsWith('.bmp'))
    .map((file) => file.split(sep).join('/'));

  // Poses that look alike name one shared picture, so a file may be named by several poses.
  const pictures = [...new Set(files)];

  assert.deepEqual(pictures.sort(), actual.sort(), 'Every sprite must belong to a named pose');
  const imports = pictures.map(
    (file, index) => `import image${index} from ${JSON.stringify(`./${file}`)};`,
  );
  // The module maps each sprite's file name (the pose's `image`) to its embedded picture.
  const entries = pictures.map((file, index) => `${JSON.stringify(file)}: image${index}`);

  return {
    name: 'actor-artwork',
    setup(builder) {
      builder.onResolve({ filter: /^badstr:actor-artwork$/ }, () => ({
        path: 'poses',
        namespace: 'actor-artwork',
      }));
      builder.onLoad({ filter: /^poses$/, namespace: 'actor-artwork' }, () => ({
        contents: [...imports, `export default {${entries.join(',')}};`].join('\n'),
        resolveDir: directory,
      }));
    },
  };
}
