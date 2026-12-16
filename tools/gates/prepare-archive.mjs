import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareArchive } from '../reference/archive.mjs';

// Makes the prepared archive that `npm run verify:archive` and the reference run use: a clone of the
// evidence tag with its original files checked, packages installed and reference built.
const root = fileURLToPath(new URL('../../', import.meta.url));
const [directory] = process.argv.slice(2);

if (directory === undefined) {
  console.error('Usage: npm run prepare:archive -- <new directory>');
  process.exit(2);
}

prepareArchive(root, resolve(directory));
