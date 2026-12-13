/** Explicit offline extraction. Normal builds consume native records and bundled BMP assets. */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ESLint } from 'eslint';
import { extractNativeMusic, extractNativePrograms } from './extract-native-programs.mjs';
import { extractArtwork } from './extract-artwork.mjs';

const executable = readFileSync('game/badstr.exe');
const hash = createHash('sha256').update(executable).digest('hex');

if (hash !== '8ac5b2f6a82de59ea939eda9a86454f060236d2d2c74d13bd8439d830577611b') {
  throw Error('Extraction requires the verified original executable');
}

const bytes = executable.subarray(512);

await extractNativePrograms(bytes);
await extractNativeMusic(bytes);
await extractArtwork(bytes);
const eslint = new ESLint({ fix: true });
const results = await eslint.lintFiles([
  'src/data/music.ts',
  'src/data/artwork.ts',
  'src/resources.ts',
]);

await ESLint.outputFixes(results);

if (results.some((result) => result.errorCount > 0)) {
  throw Error('Generated native data failed lint checks');
}

console.log(
  'Extracted native actor records, archived stage evidence, musical patterns and individual BMP assets.',
);
