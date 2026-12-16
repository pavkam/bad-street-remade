// Records the original's frame cases on the prepared archive of the tagged original (npm run
// prepare:archive) and compares the recording with the subject's fixture (exit 1 when it differs).
//   node tools/reference/record-frames.mjs <archive> <subject>           compare with the fixture
//   node tools/reference/record-frames.mjs <archive> <subject> --write   write the fixture when there is none yet
//   node tools/reference/record-frames.mjs <archive> <subject> --case <id>   record one case and print its runs
// A fixture is never overwritten: it records the original (see tools/reference/observations/README.md).
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadOriginalAssets } from './observations/extra.mjs';
import { recordStageCards } from './observations/stage-card.mjs';
import { recordMenu } from './observations/menu.mjs';
import { recordGameOver } from './observations/game-over.mjs';
import { recordStageCount } from './observations/stage-count.mjs';
import { recordTwoPlayers } from './observations/two-players.mjs';
import { stageCardCases } from '../../tests/replays/stage-card-cases.mjs';
import { menuCases } from '../../tests/replays/menu-cases.mjs';
import { gameOverCases } from '../../tests/replays/table-cases.mjs';
import { stageCountCases } from '../../tests/replays/stage-count-cases.mjs';
import { twoPlayerCases } from '../../tests/replays/two-player-cases.mjs';

const subjects = {
  'stage-cards': {
    fixture: new URL('../../tests/fixtures/stage-cards.json', import.meta.url),
    cases: stageCardCases,
    record: recordStageCards,
  },
  'stage-count': {
    fixture: new URL('../../tests/fixtures/stage-count.json', import.meta.url),
    cases: stageCountCases,
    record: recordStageCount,
  },
  'two-players': {
    fixture: new URL('../../tests/fixtures/two-players.json', import.meta.url),
    cases: twoPlayerCases,
    record: recordTwoPlayers,
  },
  'game-over': {
    fixture: new URL('../../tests/fixtures/game-over.json', import.meta.url),
    cases: gameOverCases,
    record: recordGameOver,
  },
  menu: {
    fixture: new URL('../../tests/fixtures/menu.json', import.meta.url),
    cases: menuCases,
    record: recordMenu,
  },
};
const [archiveArgument, subjectName, option, only] = process.argv.slice(2);
const subject = subjects[subjectName];

assert.ok(
  archiveArgument && subject,
  `usage: node tools/reference/record-frames.mjs <archive> <${Object.keys(subjects).join(
    '|',
  )}> [--write|--case id]`,
);
const { createSceneReference } = await import(
  pathToFileURL(join(resolve(archiveArgument), 'tests/scene-reference.mjs')).href
);
const assets = loadOriginalAssets(resolve(archiveArgument));
const records = {};

for (const spec of subject.cases.filter((one) => option !== '--case' || one.id === only)) {
  for (const graphics of ['cga', 'ega']) {
    records[`${spec.id}/${graphics}`] = subject.record(
      createSceneReference,
      assets,
      spec,
      graphics,
    );
  }
}

if (option === '--write') {
  assert.ok(!existsSync(subject.fixture), 'the fixture exists; it is never overwritten');
  writeFileSync(subject.fixture, `${JSON.stringify(records)}\n`);
} else if (option === '--case') {
  for (const [key, record] of Object.entries(records)) {
    console.log(key, record.renders, 'renders', record.holds.length, 'holds');
    console.log(record.holds.join('\n'));
  }
} else {
  assert.deepEqual(
    JSON.parse(JSON.stringify(records)),
    JSON.parse(readFileSync(subject.fixture, 'utf8')),
  );
  console.log(`${Object.keys(records).length} ${subjectName} recordings equal the fixture`);
}
