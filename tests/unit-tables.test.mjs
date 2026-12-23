import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { standIn } from './adapters/street-units.mjs';
import { UnitKind } from './adapters/unit-kinds.mjs';
import { captureUnitTables } from './pins/unit-tables/unit-tables-capture.mjs';

const pinned = JSON.parse(
  readFileSync(new URL('./fixtures/unit-tables.json', import.meta.url), 'utf8'),
);
const actual = JSON.parse(JSON.stringify(captureUnitTables()));

for (const name of Object.keys(pinned)) {
  test(`the game's ${name} match the expected values`, () => {
    assert.deepEqual(actual[name], pinned[name]);
  });
}

test('every part of the assembly is in the fixture', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(pinned));
});

test('the bulldog and the cat answer a grab, each with a bubble of its own', () => {
  const match = createGame();
  const answers = [];

  for (const kind of Object.values(UnitKind)) {
    standIn(match, undefined, kind).whenGrabbed({
      launch: (launched) => answers.push([kind, launched.kind, launched.behavior]) > 0,
    });
  }

  assert.deepEqual(answers, [
    [UnitKind.Bulldog, UnitKind.SpeechBubble, SpawnBehavior.NiceDogBubble],
    [UnitKind.Cat, UnitKind.SpeechBubble, SpawnBehavior.GoodKittyBubble],
  ]);
});
