import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { assignPlayerState } from './adapters/session-probe.mjs';
import { entryState, scenarios } from './replays/scenarios.mjs';

// What dos-verification-v1 hands the candidate as the first entry of each tape: its own entryState(),
// recorded once from the tag (30da342) for all 23 tagged scenarios. The reference run feeds exactly
// these through assignPlayerState; a name the adapter drops would change the first street silently
// (the street would count as finished and its encounter would open 36 frames early).
const tagged = JSON.parse(
  readFileSync(new URL('./fixtures/tag-entry-states.json', import.meta.url), 'utf8'),
);
const NAMES = [
  'completionCountdown',
  'difficulty',
  'progress',
  'stageOnes',
  'stageTens',
  'variant',
];

test('the tag hands over only the names the adapter translates', () => {
  const handed = new Set(Object.values(tagged).flatMap((entry) => Object.keys(entry)));

  assert.deepEqual([...handed].sort(), NAMES);
});

test('every tagged entry reaches the player in full', () => {
  for (const [id, entry] of Object.entries(tagged)) {
    const { session } = new GameComponents({ randomInteger: () => 0 });
    const player = session.active;

    assignPlayerState(player, entry);

    if (entry.variant !== undefined) {
      assert.equal(player.streetId, entry.variant, id);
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
      assert.deepEqual(player.completion, { kind: 'held' }, id);
    }
  }
});

test("the candidate shares the tag path: its entries for the tagged scenarios are the tag's", () => {
  for (const scenario of scenarios) {
    if (scenario.id in tagged) {
      assert.deepEqual(entryState(scenario), tagged[scenario.id], scenario.id);
    }
  }
});

test('a name the adapter does not know is an error, not a dropped value', () => {
  const player = new GameComponents({ randomInteger: () => 0 }).session.active;

  assert.throws(
    () => assignPlayerState(player, { completionCountdwn: 250 }),
    /neither this adapter/,
  );
  assert.throws(
    () => assignPlayerState(player, { variant: 4, stageCleared: true }),
    /neither this adapter/,
  );
});
