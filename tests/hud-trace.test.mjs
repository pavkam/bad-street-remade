import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { traceHud } from './adapters/hud-trace.mjs';

const expected = JSON.parse(
  readFileSync(new URL('./fixtures/hud-trace.json', import.meta.url), 'utf8'),
);

test('the HUD draws the same tiles and asks for the same redraws, in order, for every panel update', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(traceHud())), expected);
});
