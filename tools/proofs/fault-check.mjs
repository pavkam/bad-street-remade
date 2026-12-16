// Proof that the rules check catches faults: each fault below changes one value of the built game
// (dist/) the way a slip in a rule would, and the rules check (tests/gameplay-rules-*.test.mjs) must
// turn red for it. The unchanged build is run first and must be green. Not a game test; it takes a
// few seconds per fault. Run after `npm run build`:  node tools/proofs/fault-check.mjs
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const FAULTS = [
  {
    name: 'a damage value',
    file: 'dist/game/actors/mafioso/hits.js',
    from: 'near: -20, far: 30 }, 2)',
    to: 'near: -20, far: 30 }, 3)',
  },
  {
    name: 'a percent of a choice',
    file: 'dist/game/parameters.js',
    from: 'declinePercent: 45',
    to: 'declinePercent: 44',
    // A single tape holds this choice; the rule itself is pinned directly.
    alsoRun: ['tests/tuning-odds.test.mjs', 'tests/parameters.test.mjs'],
  },
  {
    name: 'a timer',
    file: 'dist/game/actors/mafioso/mafioso.js',
    from: 'timeoutSeconds: 12.8',
    to: 'timeoutSeconds: 12.48',
  },
  {
    name: 'the bound of a random draw',
    file: 'dist/game/actors/actor.js',
    from: 'const CHANCE_DRAW_VALUES = 200',
    to: 'const CHANCE_DRAW_VALUES = 199',
  },
  {
    name: 'a sound (the cue a strike asks for)',
    file: 'dist/game/actors/mafioso/moves.js',
    from: 'strikeCue: SoundCueId.MafiosoMiddleStrike,',
    to: 'strikeCue: SoundCueId.LowHit,',
  },
];

const tests = readdirSync('tests')
  .filter((name) => /^gameplay-rules-\d+\.test\.mjs$/.test(name))
  .map((name) => `tests/${name}`);

function runRules(extra = []) {
  const run = spawnSync('node', ['--test', '--test-concurrency=3', ...tests, ...extra], {
    encoding: 'utf8',
  });
  const failed = [...run.stdout.matchAll(/^✖ (.+?) \(/gm)].map((match) => match[1]);

  return { green: run.status === 0, failed: [...new Set(failed)] };
}

const baseline = runRules();

if (!baseline.green) {
  console.error('The unchanged build is not green; no fault can be judged.');
  process.exit(2);
}

let missed = 0;

for (const fault of FAULTS) {
  const original = readFileSync(fault.file, 'utf8');
  const at = original.indexOf(fault.from);

  // The first place is the fault; the same text may stand elsewhere in the file.
  if (at < 0) {
    console.error(`${fault.name}: ${fault.from} is not in ${fault.file}`);
    process.exit(2);
  }

  writeFileSync(
    fault.file,
    original.replace(fault.from, () => fault.to),
  );

  try {
    const result = runRules(fault.alsoRun);

    missed += result.green ? 1 : 0;
    console.log(
      `${result.green ? 'MISSED ' : 'caught '} ${fault.name} (${fault.file}): ${result.failed.length} tests red`,
      result.failed.slice(0, 3),
    );
  } finally {
    writeFileSync(fault.file, original);
  }
}

process.exit(missed === 0 ? 0 : 1);
