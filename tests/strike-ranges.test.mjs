import assert from 'node:assert/strict';
import { UnitKind } from './adapters/recorded/kinds.mjs';
import { unitPoses } from '../dist/units/families.js';
import test from 'node:test';
import { Impact } from '../dist/units/impact.js';
import { hit } from '../dist/units/hit.js';
import { reachesAcross, reachesInHeight } from '../dist/playfield/combat.js';
import { approachLands, spanOf, strikeWindow } from './adapters/strike-probe.mjs';

const STAND = unitPoses[UnitKind.Mafioso].poses.WalkUpright;

/** Where a hit of this reach lands on the mafioso's standing pose. */
function windowOf(reach) {
  return strikeWindow(hit(Impact.Combination, { ...reach, damage: 1 }), {
    attackerPose: STAND,
    targetPose: STAND,
  });
}

test('a strike at one height is the range whose ends meet', () => {
  const point = windowOf({ height: 40, near: 0, far: 60 });
  const meeting = windowOf({ height: { top: 40, bottom: 40 }, near: 0, far: 60 });

  assert.deepEqual(meeting, point);
  assert.ok(point.up.length > 0 && point.across.length > 0);
});

test('a range of heights lands wherever the point of any height in it lands', () => {
  const span = windowOf({ height: { top: 80, bottom: 20 }, near: 0, far: 60 });
  const top = windowOf({ height: 80, near: 0, far: 60 });
  const bottom = windowOf({ height: 20, near: 0, far: 60 });
  const union = new Set([...top.up, ...bottom.up]);

  for (const rows of union) {
    assert.ok(span.up.includes(rows), `${String(rows)} rows`);
  }

  assert.ok(span.up.length > top.up.length && span.up.length > bottom.up.length);
  assert.deepEqual(span.across, top.across);
});

test('a range that crosses the wrap of the rows lands wherever either end lands', () => {
  const reachOf = (height) => hit(Impact.Combination, { height, near: 0, far: 60, damage: 1 });
  const crossing = reachOf({ top: 40, bottom: -80 });
  const attacker = { groundRow: 20 };
  const target = { pose: STAND, groundRow: 0 };
  let landed = 0;

  for (let ground = 0; ground < 256; ground++) {
    target.groundRow = ground;
    const ends = [reachOf(40), reachOf(-80)].some((end) => reachesInHeight(attacker, target, end));
    const range = reachesInHeight(attacker, target, crossing);

    assert.ok(!ends || range, `row ${String(ground)}: an end lands but the range does not`);
    landed += Number(range);
  }

  assert.ok(landed > 0);
});

test('an upside-down range is rejected', () => {
  assert.throws(
    () => hit(Impact.Combination, { height: { top: 20, bottom: 40 }, near: 0, far: 60 }),
    /top of the height range of a hit lies below its bottom/,
  );
});

// Positions move on the rule grid of two world units, so a reach boundary between two grid lines acts
// like the next grid line to the right (higher x). Facing right that is the next multiple up (15 acts
// as 16); facing left the distances are measured leftwards, so it is the next multiple down (15 acts
// as 14). An author cannot write an odd reach (`hit` refuses it), so the reach is made by hand here.
test('an odd reach acts like its neighbour to the right: the even one above facing right, below facing left', () => {
  const sweep = (near, far, facing) => {
    const attacker = { pose: STAND, facing, projectedX: 200 };
    const target = { ...attacker };
    const across = [];

    for (let offset = -160; offset <= 160; offset += 2) {
      target.projectedX = 200 + offset;

      if (reachesAcross(attacker, target, { near, far })) {
        across.push(offset);
      }
    }

    return across;
  };

  const cases = [
    { odd: [15, 51], right: [16, 52], left: [14, 50] },
    { odd: [-9, 33], right: [-8, 34], left: [-10, 32] },
    { odd: [1, 61], right: [2, 62], left: [0, 60] },
  ];

  for (const { odd, right, left } of cases) {
    const facingRight = sweep(odd[0], odd[1], 0);
    const facingLeft = sweep(odd[0], odd[1], 1);

    assert.ok(facingRight.length > 0 && facingLeft.length > 0);
    assert.deepEqual(facingRight, sweep(right[0], right[1], 0), `${String(odd)} facing right`);
    assert.deepEqual(facingLeft, sweep(left[0], left[1], 1), `${String(odd)} facing left`);
  }

  // An odd height needs no grid: any whole height will do.
  assert.doesNotThrow(() => hit(Impact.Combination, { height: 41, near: 0, far: 60 }));
});

test('the probe says whether a walker can step over a narrow window', () => {
  const wide = windowOf({ height: 40, near: -20, far: 80 });
  const slit = windowOf({ height: 40, near: 30, far: 32 });

  assert.ok(spanOf(wide.across) > spanOf(slit.across));
  assert.ok(approachLands(wide, 7));
  assert.ok(!approachLands(slit, 7));
});

test('an authored attack rejects malformed geometry and damage but accepts new impact names', () => {
  const reach = { height: 7, near: -4, far: 24 };

  assert.equal(hit('shove', reach).impact, 'shove');
  assert.throws(() => hit('', reach), /impact/);
  assert.throws(() => hit('shove', null), /reach/);

  for (const [name, value] of Object.entries({
    near: '4',
    far: Infinity,
    damage: -1,
    contactAhead: 3.5,
    height: null,
  })) {
    assert.throws(() => hit('shove', { ...reach, [name]: value }), new RegExp(name));
  }

  assert.throws(() => hit('shove', { ...reach, height: { top: 4, bottom: NaN } }), /bottom/);
});
