import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { defineGameplayReplays } from './replays/gameplay-suite.mjs';
import { drawsOf } from './replays/frame-record.mjs';
import { menuCases } from './replays/menu-cases.mjs';
import { replayMenu } from './replays/menu.mjs';
import { PICTURE_PROFILES } from './replays/picture-mode.mjs';

// What `npm run verify` keeps of the picture comparison, which `npm run check:pictures` makes whole: the
// opening of one street and the first menu screen, each in both profiles with every pixel and every
// presentation compared with the original's.
defineGameplayReplays(0, 1, { pictures: true, profiles: PICTURE_PROFILES, only: ['opening-3'] });

const menu = JSON.parse(readFileSync(new URL('./fixtures/menu.json', import.meta.url), 'utf8'));
const [spec] = menuCases;

for (const graphics of PICTURE_PROFILES) {
  test(`menu ${spec.id} (${graphics}): the pictures are the original's`, async () => {
    const original = menu[`${spec.id}/${graphics}`];
    const played = await replayMenu(spec, graphics, drawsOf(original.random), undefined, true);

    assert.deepEqual(
      { renders: played.renders, intervals: played.intervals, holds: played.holds },
      { renders: original.renders, intervals: original.intervals, holds: original.holds },
    );
  });
}
