// Bundles a game page of your own: node tools/build/build-page.mjs <entry.ts> <out.js> [name=folder ...]
//
//   npm run build   # first: the generated modules and dist/ it reads
//   node tools/build/build-page.mjs examples/lurker/page.ts dist/lurker-page.js lurker=examples/lurker/pictures sounds:lurker=examples/lurker/sounds
//   npm start       # then open /dist/lurker-page.html
//
// The entry is a TypeScript module (an example's, or your own) that exports `start()`, which makes a BrowserGame with its own
// streets and families (examples/lurker/page.ts is one); each name=folder gives the entry
// `import pictures from 'badstr:pictures:<name>'`, every bitmap below the folder; each sounds:name=folder gives
// `import sounds from 'badstr:sounds:<name>'`, every score file in it. The shipped game is
// built by `npm run build` and does not change.
import { access, readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { bundlePage, GENERATED, inRoot } from './page-bundle.mjs';

const [entry, outfile, ...folders] = process.argv.slice(2);

if (entry === undefined || outfile === undefined) {
  throw new Error('Usage: node tools/build/build-page.mjs <entry.ts> <out.js> [name=folder ...]');
}

try {
  await access(GENERATED.spriteSizes);
} catch {
  throw new Error('dist/ has no generated modules: run npm run build first');
}

const { spriteFiles } = await import('../../dist/game/actors/families.js');

/** The folders of one kind: `name=folder` for pictures, `sounds:name=folder` for sounds. */
function foldersOf(kind) {
  return Object.fromEntries(
    folders
      .filter((argument) => argument.startsWith('sounds:') === (kind === 'sounds'))
      .map((argument) => {
        const [name, directory] = argument.replace(/^sounds:/, '').split('=');

        if (name === undefined || directory === undefined || directory === '') {
          throw new Error(
            `A folder is written name=folder or sounds:name=folder, not "${argument}"`,
          );
        }

        return [name, inRoot(directory)];
      }),
  );
}

await bundlePage({
  entry,
  outfile,
  pictureFolders: foldersOf('pictures'),
  soundFolders: foldersOf('sounds'),
  spriteFiles,
});

// The page beside the bundle (`dist/lurker-page.html` for `dist/lurker-page.js`): index.html with its
// script replaced by one that starts the entry's `start()`, which `npm start` serves from dist/.
const page = (await readFile(inRoot('index.html'), 'utf8')).replace(
  /<script type="module">[\s\S]*?<\/script>/,
  `<script type="module">
    import { start } from './${basename(outfile)}';

    start().initialize();
  </script>`,
);

await writeFile(inRoot(outfile.replace(/\.js$/, '.html')), page);
