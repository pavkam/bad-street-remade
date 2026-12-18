import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { assignPlayerState } from './adapters/session-probe.mjs';
import { entryState, scenarios } from './replays/scenarios.mjs';

// What each recorded scenario hands the game as the first entry of its tape (23 scenarios). The
// replays feed exactly these through assignPlayerState; a name the adapter drops would change the first street silently
// (the street would count as finished and its encounter would open 36 frames early).
const recordedEntries = JSON.parse(
  readFileSync(new URL('./fixtures/entry-states.json', import.meta.url), 'utf8'),
);
const NAMES = [
  'completionCountdown',
  'difficulty',
  'progress',
  'stageOnes',
  'stageTens',
  'variant',
];

test('the tapes hand over only the names the adapter translates', () => {
  const handed = new Set(Object.values(recordedEntries).flatMap((entry) => Object.keys(entry)));

  assert.deepEqual([...handed].sort(), NAMES);
});

test('every recorded entry reaches the player in full', () => {
  for (const [id, entry] of Object.entries(recordedEntries)) {
    const { session } = createGame({ randomInteger: () => 0 });
    const player = session.active;

    assignPlayerState(player, entry);

    if (entry.variant !== undefined) {
      assert.equal(player.streetIndex, entry.variant - 1, id);
    }

    if (entry.difficulty !== undefined) {
      assert.equal(player.checkpoint, entry.difficulty, id);
    }

    if (entry.stageTens !== undefined) {
      assert.equal(player.stageNumber, (entry.stageTens - 48) * 10 + (entry.stageOnes - 48), id);
    }

    if (entry.progress !== undefined) {
      assert.equal(player.earnsTimeBonus, true, id);
    }

    if (entry.completionCountdown !== undefined) {
      // A checkpoint entry is a street being played: held, not cleared.
      assert.equal(player.stage, 'held', id);
    }
  }
});

test('the scenarios build the same entries the fixture records', () => {
  for (const scenario of scenarios) {
    if (scenario.id in recordedEntries) {
      assert.deepEqual(entryState(scenario), recordedEntries[scenario.id], scenario.id);
    }
  }
});

test('a name the adapter does not know is an error, not a dropped value', () => {
  const player = createGame({ randomInteger: () => 0 }).session.active;

  assert.throws(
    () => assignPlayerState(player, { completionCountdwn: 250 }),
    /neither this adapter/,
  );
  assert.throws(
    () => assignPlayerState(player, { variant: 4, stageCleared: true }),
    /neither this adapter/,
  );
});
