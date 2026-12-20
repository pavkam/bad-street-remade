// The training page is a separate entry. Never change the game's launch page or bundle.
import { copyFile } from 'node:fs/promises';
import { bundlePage, inRoot } from './page-bundle.mjs';

await bundlePage({ entry: 'examples/punch-lab/page.ts', outfile: 'dist/punch-lab.js' });
await copyFile(inRoot('examples/punch-lab/index.html'), inRoot('dist/punch-lab.html'));
