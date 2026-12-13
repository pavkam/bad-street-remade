/** Compile frozen address codecs for offline verification; never imported by the browser. */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { transformSync } from 'esbuild';

mkdirSync('.analysis/test-data-codecs', { recursive: true });

for (const file of readdirSync('tools/verification/data-codecs').filter((name) =>
  name.endsWith('.ts'),
)) {
  let source = readFileSync(`tools/verification/data-codecs/${file}`, 'utf8');

  source = source.replace(/from '\.\.\/data\/(\w[\w-]*)\.js'/g, "from './data-$1.js'");
  source = source.replaceAll("from '../game/script-opcodes.js'", "from './script-opcodes.js'");
  source = source.replaceAll("from '../game/game-rules.js'", "from './actors-game-rules.js'");
  source = source.replace(/from '\.\.\/game\/([^']+)'/g, "from '../../dist/game/$1'");
  const result = transformSync(source, { loader: 'ts', format: 'esm', target: 'es2022' });

  writeFileSync(`.analysis/test-data-codecs/${file.replace('.ts', '.js')}`, result.code);
}

// Keep the pre-migration encounter interpreter independent of the new generator runner.
writeFileSync(
  '.analysis/test-data-codecs/level-configuration-reference.js',
  transformSync(readFileSync('tools/verification/levels/configuration-reference.ts', 'utf8'), {
    loader: 'ts',
    format: 'esm',
    target: 'es2022',
  }).code,
);

const stageReference = readFileSync('tools/verification/levels/stage-reference.ts', 'utf8')
  .replaceAll("from '../encoding.js'", "from '../../dist/game/encoding.js'")
  .replaceAll("from '../game-rules.js'", "from '../../dist/game/game-rules.js'");

writeFileSync(
  '.analysis/test-data-codecs/level-one-stage-reference.js',
  transformSync(stageReference, { loader: 'ts', format: 'esm', target: 'es2022' }).code,
);

writeFileSync(
  '.analysis/test-data-codecs/stage-programs.js',
  transformSync(readFileSync('tools/verification/levels/stage-programs.ts', 'utf8'), {
    loader: 'ts',
    format: 'esm',
    target: 'es2022',
  }).code,
);

// The pre-migration actor runtime is an independent, offline comparison implementation.
for (const file of readdirSync('tools/verification/actors').filter((name) =>
  name.endsWith('.ts'),
)) {
  let source = readFileSync(`tools/verification/actors/${file}`, 'utf8');

  source = source.replaceAll('INTERACTION_CALLBACK_OPERANDS', 'INTERACTION_DAMAGE_BY_DEFINITION');

  source = source.replace(
    /from '(?:\.\.\/)+data\/action-scripts\.js'/g,
    "from './actors-action-programs.js'",
  );
  source = source.replace(
    /from '(?:\.\.\/)+data\/command-actions\.js'/g,
    "from './actors-command-actions.js'",
  );
  source = source.replace(/from '(?:\.\.\/)+data\/([^']+)'/g, "from '../../dist/data/$1'");
  source = source.replace(/from '(?:\.\.\/)+game-rules\.js'/g, "from './actors-game-rules.js'");
  source = source.replace(/from '(?:\.\.\/)+encoding\.js'/g, "from '../../dist/game/encoding.js'");
  source = source.replaceAll(
    "from '../../../src/game/game-rules.js'",
    "from '../../dist/game/game-rules.js'",
  );
  source = source.replaceAll("from './kinds.js'", "from '../../dist/game/entities/kinds.js'");
  source = source.replaceAll("from '../tiles.js'", "from '../../dist/game/rendering/tiles.js'");
  const result = transformSync(source, { loader: 'ts', format: 'esm', target: 'es2022' });

  writeFileSync(`.analysis/test-data-codecs/actors-${file.replace('.ts', '.js')}`, result.code);
}
