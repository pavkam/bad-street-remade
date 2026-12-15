import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/game/actors/action.js';
import { hit, interactionTable } from '../dist/game/actors/interactions.js';
import { sheet } from '../dist/game/actors/mafioso/poses.js';
import { GameComponents } from '../dist/game/components.js';
import { approachLands, spanOf, strikeWindow } from './adapters/strike-probe.mjs';

const STAND = sheet.frames.WalkUpright;

/** A game whose hit 0 is `reach`, so the probe measures it on the mafioso's standing pose. */
function windowOf(reach) {
  const game = new GameComponents(() => 0);

  game.actorContext.interactions[0] = interactionTable({ 0: hit(Impact.Combination, reach, 1) })[0];

  return strikeWindow(0, { attackerFrame: STAND, targetFrame: STAND, game });
}

test('a strike at one height is the range whose ends meet', () => {
  const point = windowOf({ height: -40, near: 0, far: 60 });
  const meeting = windowOf({ height: { top: -40, bottom: -40 }, near: 0, far: 60 });

  assert.deepEqual(meeting, point);
  assert.ok(point.up.length > 0 && point.across.length > 0);
});

test('a range of heights lands wherever the point of any height in it lands', () => {
  const span = windowOf({ height: { top: -80, bottom: -20 }, near: 0, far: 60 });
  const top = windowOf({ height: -80, near: 0, far: 60 });
  const bottom = windowOf({ height: -20, near: 0, far: 60 });
  const union = new Set([...top.up, ...bottom.up]);

  for (const rows of union) {
    assert.ok(span.up.includes(rows), `${String(rows)} rows`);
  }

  assert.ok(span.up.length > top.up.length && span.up.length > bottom.up.length);
  assert.deepEqual(span.across, top.across);
});

test('a distance or height between two art pixels, or an upside-down range, is rejected', () => {
  assert.throws(
    () => interactionTable({ 0: hit(Impact.Combination, { height: -41, near: 0, far: 60 }) }),
    /not a multiple of two world units/,
  );
  assert.throws(
    () => interactionTable({ 0: hit(Impact.Combination, { height: -40, near: 1, far: 60 }) }),
    /not a multiple of two world units/,
  );
  assert.throws(
    () =>
      interactionTable({
        0: hit(Impact.Combination, { height: { top: -20, bottom: -40 }, near: 0, far: 60 }),
      }),
    /top of a height range/,
  );
});

test('the probe says whether a walker can step over a narrow window', () => {
  const wide = windowOf({ height: -40, near: -20, far: 80 });
  const slit = windowOf({ height: -40, near: 30, far: 32 });

  assert.ok(spanOf(wide.across) > spanOf(slit.across));
  assert.ok(approachLands(wide, 7));
  assert.ok(!approachLands(slit, 7));
});
