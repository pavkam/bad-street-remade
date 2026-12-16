import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { panelPictures } from './adapters/hud-pictures.mjs';

const expected = JSON.parse(
  readFileSync(new URL('./fixtures/hud-pictures.json', import.meta.url), 'utf8'),
);

test('the status panel looks the same after every call of the HUD trace', () => {
  assert.deepEqual(panelPictures(), expected);
});
