// Bundles a game page of your own: node tools/build-page.mjs <entry.ts> <out.js> [name=folder ...]
//
//   npm run build   # first: the generated modules and dist/ it reads
//   node tools/build-page.mjs src/examples/lurker/page.ts dist/lurker-page.js lurker=examples/lurker/pictures
//   npm start       # then open /dist/lurker-page.html
//
// The entry is a TypeScript module below src/ that exports `start()`, which makes a BrowserGame with its own
// streets and families (src/examples/lurker/page.ts is one); each name=folder gives the entry
// `import pictures from 'badstr:pictures:<name>'`, every bitmap below the folder. The shipped game is
// built by `npm run build` and does not change.
import { access, readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { bundlePage, GENERATED, inRoot } from './page-bundle.mjs';

const [entry, outfile, ...folders] = process.argv.slice(2);

if (entry === undefined || outfile === undefined) {
  throw new Error('Usage: node tools/build-page.mjs <entry.ts> <out.js> [name=folder ...]');
}

try {
  await access(GENERATED.spriteSizes);
} catch {
  throw new Error('dist/ has no generated modules: run npm run build first');
}

const { spriteFiles } = await import('../dist/game/actors/sheets.js');
const pictureFolders = Object.fromEntries(
  folders.map((argument) => {
    const [name, directory] = argument.split('=');

    if (name === undefined || directory === undefined || directory === '') {
      throw new Error(`A picture folder is written name=folder, not "${argument}"`);
    }

    return [name, inRoot(directory)];
  }),
);

await bundlePage({ entry, outfile, pictureFolders, spriteFiles });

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
