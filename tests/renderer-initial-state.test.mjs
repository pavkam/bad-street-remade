import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { recordedFirstBand } from './adapters/recorded/first-band.mjs';
import { ownerRecords } from './pins/asset-allocation/owner-cells.mjs';

// The starting values of the scene renderer, captured before they moved from a defaults table
// into the renderer's own field initialisers.
const initial = () => {
  const game = new GameComponents();
  const fields = { ...game.renderer };

  Object.assign(fields, recordedFirstBand(), { firstBandY: 0, propDoubledLines: false });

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

  // State the full-frame composition keeps between frames, which the recording predates: the cells whose
  // picture is held, what the sprite slots drew last, the player's origin correction and the scroll flag.
  // The invalidation union lives in the repaint box now; the record names it `invalidated`.
  fields.invalidated = fields.repaintBox.box;

  for (const name of [
    'repaintBox',
    'spriteMemory',
    'playerOrigin',
    'streetScrolled',
    // The text the screen shows is a record the recording predates (it was cells of the planes).
    'backdrop',
    // What the status panel shows, kept as values (the recording read it back from the tile planes).
    'hudShown',
  ]) {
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
  // The camera column the street was last scrolled to is the camera's now (takeScroll).
  delete recorded.framePulse;
  // The display profile the renderer chose (null until then) went with the CGA look (#1151).
  delete recorded.profile;
  // The picture is composed whole each frame: the per-slot views with their repaint boxes, the
  // background cache selector, the copy band and the pending and flush rectangles are gone. The
  // pending rectangle (the whole playfield until the first frame) is the invalidation union.
  recorded.invalidated = recorded.pendingBounds;

  for (const name of [
    'entityViews',
    'pendingBounds',
    'flushBounds',
    'backgroundSource',
    'copyTop',
    'copyBottom',
    // The clip rectangle is a parameter of each draw.
    'clipLeft',
    'clipRight',
    'clipTop',
    'clipBottom',
  ]) {
    delete recorded[name];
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

  // The tile planes and the walk over them (planes, palette rows, colour modes, the walk's six
  // position fields) are gone, and with them the palette colours they were drawn with: the picture
  // is painted from records, the background colour is a parameter (#1188).
  for (const name of [
    'primaryTiles',
    'overlayTiles',
    'palettes',
    'tileColorModes',
    'tileLine',
    'tileRow',
    'colorRow',
    'firstTileColumn',
    'rectangleWidth',
    'paletteRow',
    'foregroundColorA',
    'foregroundColorB',
    'paletteBackground',
    'paletteForegroundA',
    'paletteForegroundB',
  ]) {
    delete recorded[name];
  }

  assert.deepEqual(initial(), recorded);
});
