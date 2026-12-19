// Writes the game's baselines. tests/replays/baseline.json: for every tape, the game's own state every 32 frames, with the clock
// and the speaker requests, and the sound frame by frame, as the game plays it now. It is written again only for an
// approved change of play, in a commit of its own whose diff shows what moved; without --replace it refuses
// to write over the file.
// The same holds for the screens' baselines it writes after it: the menu, game over, stage cards and count,
// two players, name entry, attract demo, session carry-over, actor play and keyboard fixtures in
// tests/fixtures/, and the camera routes in tests/replays/camera-baseline.json. Their inputs (draws, keys,
// route lengths) stay; their outputs come from the game. Then
// the pins of tests/pins/, each fixture the whole output of its capture (the list at the end).
//   node tools/baseline/write-baseline.mjs [--replace] [--only name-entry --only ui-residue]
import { parseArgs } from 'node:util';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { replay } from '../../tests/replays/controller.mjs';
import { scenarios } from '../../tests/replays/scenarios.mjs';

const blackBeltFollowup = JSON.parse(
  readFileSync(new URL('../../tests/fixtures/karate-followup.json', import.meta.url), 'utf8'),
);
import { soundWatcher } from '../../tests/replays/sound-frames.mjs';
import { compared, drawsOf } from '../../tests/replays/frame-record.mjs';
import { menuCases } from '../../tests/replays/menu-cases.mjs';
import { replayMenu } from '../../tests/replays/menu.mjs';
import { gameOverCases } from '../../tests/replays/table-cases.mjs';
import { replayGameOver } from '../../tests/replays/game-over.mjs';
import { stageCardCases } from '../../tests/replays/stage-card-cases.mjs';
import { replayStageCards } from '../../tests/replays/stage-cards.mjs';
import { stageCountCases } from '../../tests/replays/stage-count-cases.mjs';
import { replayStageCount } from '../../tests/replays/stage-count.mjs';
import { twoPlayerCases } from '../../tests/replays/two-player-cases.mjs';
import { replayTwoPlayers } from '../../tests/replays/two-players.mjs';
import { nameCases } from '../../tests/replays/name-cases.mjs';
import { replayNameEntry } from '../../tests/replays/name-entry.mjs';
import { playCarryover } from '../../tests/replays/session-carryover.mjs';
import { captureActorPlay } from '../../tests/pins/actor-play/actor-play-capture.mjs';
import { playKeyboard } from '../../tests/replays/keyboard.mjs';
import { playDemo } from '../../tests/replays/attract-demo.mjs';
import { cameraInput } from '../../tests/replays/camera-route.mjs';
import { verifyCameraRoute } from '../../tests/replays/camera.mjs';

const BASELINE = new URL('../../tests/replays/baseline.json', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const random = read('../../tests/replays/random.json');

const {
  values: { replace, only },
} = parseArgs({
  options: {
    replace: { type: 'boolean' },
    only: { type: 'string', multiple: true },
  },
});
const pending = new Set(only);

function selected(name) {
  pending.delete(name);
  return only === undefined || only.includes(name);
}

assert.ok(
  replace || (!only && !existsSync(BASELINE)),
  'tests/replays/baseline.json exists; pass --replace to write it again',
);

if (selected('tapes')) {
  const tapes = {};

  for (const scenario of [...scenarios, blackBeltFollowup]) {
    const tape = random[scenario.id];
    const intervals = [];
    const sound = soundWatcher();
    let draws = 0;

    await replay(
      scenario,
      (frame, limit) => {
        const next = tape[draws++];

        assert.deepEqual(
          [frame, limit],
          next.slice(0, 2),
          `${scenario.id}: random request ${draws}`,
        );

        return next[2];
      },
      (actual) => {
        intervals.push({
          frame: actual.frame,
          tick: actual.tick,
          state: actual.ownState,
          audio: actual.audio,
        });
      },
      (frame, game) => sound.inspectFrame(frame, game),
      undefined,
      sound.onBoundary,
      { pictures: false },
    );
    assert.equal(draws, tape.length, `${scenario.id}: every random draw`);
    tapes[scenario.id] = { intervals, sound: sound.encoded() };
    console.log(scenario.id, intervals.length);
  }

  writeFileSync(BASELINE, `${JSON.stringify({ version: 1, tapes }, null, 2)}\n`);
  console.log(`${Object.keys(tapes).length} tapes written`);
}

// The screens' baselines. Each keeps its inputs (draws, keys, lengths) and gets its outputs from the game.

/** The stored entry with every output the game played put in its place, in the stored order. */
function refreshed(stored, played, id) {
  const outputs = Object.keys(stored).filter((key) => !INPUTS.has(key));

  for (const key of outputs) {
    assert.ok(key in played, `${id}: the game gives no ${key}`);
  }

  return Object.fromEntries(
    Object.entries(stored).map(([key, value]) => [key, INPUTS.has(key) ? value : played[key]]),
  );
}

const INPUTS = new Set(['random', 'draws', 'level', 'checkpoint']);

async function rewrite(name, play) {
  if (!selected(name)) {
    return;
  }

  const url = new URL(`../../tests/fixtures/${name}.json`, import.meta.url);
  const stored = JSON.parse(readFileSync(url, 'utf8'));
  const entries = {};

  for (const [id, entry] of Object.entries(stored)) {
    entries[id] = refreshed(entry, await play(id, entry), `${name} ${id}`);
  }

  writeFileSync(url, `${JSON.stringify(entries, null, 2)}\n`);
  console.log(name, Object.keys(entries).length);
}

/** A run recorded as the frame tests compare it, with what else the case keeps. */
const framed = (played) => ({ ...played, ...compared(played) });
const byId = (cases) => (id) => cases.find((spec) => spec.id === id);

for (const [name, cases, replayCase] of [
  ['menu', menuCases, replayMenu],
  ['game-over', gameOverCases, replayGameOver],
  ['stage-cards', stageCardCases, replayStageCards],
  ['stage-count', stageCountCases, replayStageCount],
  ['two-players', twoPlayerCases, replayTwoPlayers],
]) {
  await rewrite(name, async (id, entry) =>
    framed(await replayCase(byId(cases)(id), drawsOf(entry.random))),
  );
}

await rewrite('name-entry', async (id, entry) =>
  framed(await replayNameEntry(byId(nameCases)(id), entry.random)),
);
await rewrite('attract-demo', (cause) => playDemo(cause));

// One case each: the whole file is the entry.
for (const [name, play] of [
  ['session-carryover', async () => framed(await playCarryover())],
  ['actor-play', captureActorPlay],
]) {
  if (!selected(name)) {
    continue;
  }

  const url = new URL(`../../tests/fixtures/${name}.json`, import.meta.url);
  const stored = JSON.parse(readFileSync(url, 'utf8'));

  writeFileSync(url, `${JSON.stringify(refreshed(stored, await play(), name), null, 2)}\n`);
  console.log(name);
}

if (selected('keyboard')) {
  // A press no page can produce (the test leaves it out) keeps its stored answer.
  const url = new URL('../../tests/fixtures/keyboard.json', import.meta.url);
  const stored = JSON.parse(readFileSync(url, 'utf8'));
  const answers = playKeyboard();

  assert.equal(answers.length, stored.length);
  writeFileSync(
    url,
    `${JSON.stringify(
      answers.map((answer, index) => answer ?? stored[index]),
      null,
      2,
    )}\n`,
  );
  console.log('keyboard', answers.length);
}

if (selected('camera')) {
  const url = new URL('../../tests/replays/camera-baseline.json', import.meta.url);
  const stored = JSON.parse(readFileSync(url, 'utf8'));
  const routes = [];

  for (const route of stored.routes) {
    routes.push(
      refreshed(
        route,
        await verifyCameraRoute(route, cameraInput, { check: false }),
        `camera ${route.level}/${route.checkpoint}`,
      ),
    );
  }

  writeFileSync(url, `${JSON.stringify({ ...stored, routes }, null, 2)}\n`);
  console.log('camera', routes.length);
}

// The pins: each capture's whole output is its fixture.
const PINS = [
  ['enemy-plays', '../../tests/adapters/enemy-plays.mjs', 'captureEnemyPlays'],
  ['street-camera', '../../tests/adapters/street-camera.mjs', 'captureStreetCamera'],
  ['encounter-schedules', '../../tests/adapters/street-fixture.mjs', 'captureSchedules'],
  ['yield-sequences-detailed', '../../tests/adapters/yield-sequences.mjs', 'captureYieldSequences'],
  ['actor-facing', '../../tests/pins/actor-facing/actor-facing-capture.mjs', 'captureActorFacing'],
  [
    'entity-residue',
    '../../tests/pins/entity-residue/entity-residue-capture.mjs',
    'captureEntityResidue',
  ],
  [
    'asset-allocation',
    '../../tests/pins/asset-allocation/asset-allocation-capture.mjs',
    'captureAssetAllocation',
  ],
  ['geometry', '../../tests/pins/geometry/geometry-capture.mjs', 'captureGeometry'],
  [
    'game-numbering',
    '../../tests/pins/game-numbering/game-numbering-capture.mjs',
    'captureGameNumbering',
  ],
  ['props-play', '../../tests/pins/props-play/props-play-capture.mjs', 'captureProps'],
  [
    'actor-lifecycle',
    '../../tests/pins/actor-lifecycle/actor-lifecycle-capture.mjs',
    'captureActorLifecycle',
  ],
  ['pose-tables', '../../tests/pins/pose-tables/pose-tables-capture.mjs', 'capturePoseTables'],
  [
    'session-residue',
    '../../tests/pins/session-residue/session-residue-scenarios.mjs',
    'sessionResidueScenarios',
  ],
  [
    'session-rules',
    '../../tests/pins/session-rules/session-rules-scenarios.mjs',
    'sessionRuleScenarios',
  ],
  ['ui-residue', '../../tests/pins/ui-residue/ui-residue-capture.mjs', 'captureUiResidue'],
  ['hud-frames', '../../tests/pins/hud-panel/hud-frames.mjs', 'captureHudFrames'],
  ['*', '../../tests/pins/hud-panel/hud-panel-capture.mjs', 'captureHudFixtures'],
  [
    'present-frames',
    '../../tests/pins/present-frames/present-frames-scenarios.mjs',
    'presentFrameScenarios',
  ],
  [
    'entity-pool-start',
    '../../tests/pins/entity-pool/entity-pool-capture.mjs',
    'captureEntityPool',
  ],
];

// Each pin plays in a process of its own, as its test does: some pins still import adapters that change
// the game for the whole process, and one pin's must not reach another's play.
for (const [fixture, module, name] of PINS) {
  if (
    fixture === '*' ? only && !only.some((id) => id.startsWith('hud-panel-')) : !selected(fixture)
  ) {
    continue;
  }

  const source = `const { ${name} } = await import(${JSON.stringify(new URL(module, import.meta.url).href)});
process.stdout.write(JSON.stringify(await ${name}()));`;
  const played = JSON.parse(
    execFileSync(process.execPath, ['--input-type=module', '-e', source], {
      encoding: 'utf8',
      maxBuffer: 1 << 30,
    }),
  );

  // A capture of several fixtures (fixture '*') gives them by name.
  const fixtures = fixture === '*' ? played : { [fixture]: played };

  for (const [name, value] of Object.entries(fixtures)) {
    if (!selected(name)) {
      continue;
    }

    writeFileSync(
      new URL(`../../tests/fixtures/${name}.json`, import.meta.url),
      `${JSON.stringify(value, null, 2)}\n`,
    );
    console.log(name);
  }
}

assert.deepEqual([...pending], [], 'Unknown baseline names');
