import { kindOfNumber } from './adapters/recorded/kind-numbers.mjs';
import { RECORDED_SPRITE_POSES } from './adapters/recorded/pose-numbers.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { ownerRecords } from './pins/asset-allocation/owner-cells.mjs';

// The starting values of the scene renderer, captured before they moved from a defaults table
// into the renderer's own field initialisers.
const initial = () => {
  const game = new GameComponents();
  const fields = { ...game.renderer };

  // The edge mask was eight owner records; the pin adapter plays them.
  delete fields.edgeMask;
  fields.ownerCells = ownerRecords(game).map(({ savedOwner, owner, tile }) => ({
    savedOwner,
    owner,
    tile,
  }));

  // Owners, the collaborators it draws through and the per-profile scroll rows are not starting values.
  for (const name of ['parts', 'rows', 'street']) {
    delete fields[name];
  }

  return JSON.parse(
    JSON.stringify(fields, (key, value) => (ArrayBuffer.isView(value) ? Array.from(value) : value)),
  );
};

test('a new renderer starts with the recorded values', () => {
  const path = new URL('./fixtures/renderer-initial-state.json', import.meta.url);

  const recorded = JSON.parse(readFileSync(path, 'utf8'));

  // Storage since removed: the tile-rectangle's last column (never read) and the palette row's
  // second 160 entries (the CGA odd-line half, never addressed). Both were recorded as zeros.
  delete recorded.lastTileColumn;
  assert.ok(recorded.palettes.slice(160).every((entry) => entry === 0));
  recorded.palettes = recorded.palettes.slice(0, 160);

  // A view's repaint flag was a count of changed fields; it is now whether any changed.
  for (const view of recorded.entityViews) {
    view.dirty = view.dirty !== 0;

    // The view remembered the frame number it drew; it remembers that pose.
    view.pose = RECORDED_SPRITE_POSES[view.frame];
    view.previousRole =
      view.previousRole === undefined ? undefined : kindOfNumber(view.previousRole);
    delete view.frame;

    // The sprite box and the repaint box were four fields each; each is now one rectangle.
    view.box = { left: view.left, right: view.right, top: view.top, bottom: view.bottom };
    view.dirtyBox = {
      left: view.dirtyLeft,
      right: view.dirtyRight,
      top: view.dirtyTop,
      bottom: view.dirtyBottom,
    };

    for (const key of ['left', 'right', 'top', 'bottom']) {
      delete view[key];
      delete view[`dirty${key[0].toUpperCase()}${key.slice(1)}`];
    }
  }

  // The response counter started at zero: pending, but no shake. The game holds only whether a shake
  // is requested, with the street-edge latch, in the hit response.
  assert.equal(recorded.rendererResponseCount, 0);
  recorded.response = {
    shakeRequested: false,
    streetEdgeHeld: recorded.boundaryResponseHeld,
  };
  delete recorded.rendererResponseCount;
  delete recorded.boundaryResponseHeld;

  // The tile walk's six position fields are grouped in one cursor.
  recorded.cursor = {};

  for (const key of [
    'tileLine',
    'tileRow',
    'colorRow',
    'firstTileColumn',
    'rectangleWidth',
    'paletteRow',
  ]) {
    recorded.cursor[key] = recorded[key];
    delete recorded[key];
  }

  assert.deepEqual(initial(), recorded);
});
