import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GameComponents } from './native-fixture.mjs';
import { OriginalAssetImage } from '../.analysis/test-data-codecs/original-image.js';

const original = new Uint8Array(readFileSync('game/badstr.exe')).subarray(512);
const create = () => new GameComponents(new OriginalAssetImage(original));

test('components own independent entity, audio, background and high-score records', () => {
  const first = create();
  const second = create();
  const previous = second.entities.items[0].x;

  first.entities.items[0].x = 511;
  first.audio.tracks[0].pitch = 1234;
  first.background.columns[0].delay = 9;
  first.highScores.entries[0].name[0] = (second.highScores.entries[0].name[0] + 1) & 255;

  assert.equal(second.entities.items[0].x, previous);
  assert.notEqual(first.entities.items[0], second.entities.items[0]);
  assert.notEqual(first.audio.tracks[0], second.audio.tracks[0]);
  assert.notEqual(first.background.columns[0], second.background.columns[0]);
  assert.notEqual(first.highScores.entries[0].name[0], second.highScores.entries[0].name[0]);
  // Serialization follows the owned value; encoded bytes are no longer the entity's state.
  assert.equal(first.resources.original.readByte(0x75bc), 255);
  assert.equal(first.resources.original.readByte(0x75c1), 1);
});

test('player switching exchanges complete records and preserves the original progress-copy quirk', () => {
  const world = create();
  const session = world.session;

  session.playerCount = 2;
  assert.deepEqual(session.mode, { kind: 'players', count: 2 });
  session.activePlayerOrdinal = 1;
  Object.assign(session.active, { lives: 4, progress: 7, variant: 2, difficulty: 3 });
  Object.assign(session.alternate, { lives: 2, progress: 9, variant: 8, difficulty: 1 });
  const outgoing = session.active;
  const incoming = session.alternate;

  assert.equal(session.switchPlayerState(), true);
  assert.equal(session.active, incoming);
  assert.equal(session.alternate, outgoing);
  assert.equal(session.activePlayerOrdinal, 2);
  assert.equal(session.active.variant, 8);
  assert.equal(session.alternate.variant, 2);
  assert.equal(session.active.progress, 9);
  assert.equal(session.alternate.progress, 9);
  session.playerCount = 0;
  assert.deepEqual(session.mode, { kind: 'attract' });
});
