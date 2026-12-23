import assert from 'node:assert/strict';
import { SHIPPED_HITS } from './adapters/shipped-hits.mjs';
import { createHash } from 'node:crypto';
import { UnitKind } from './adapters/unit-kinds.mjs';
import test from 'node:test';
import { unitPoses } from '../dist/units/families.js';
import { reachesInHeight } from '../dist/playfield/combat.js';

// A hit's vertical reach is measured from the attacker's ground and compared with the target's hurt
// body. Rows do not wrap: a hit at the top of the picture never reaches a body at the bottom. One hash
// covers every hit, grounds of attacker and target up to both edges, and the hurt bodies of three
// drawings. Change it only with a reason stated in the commit.
const GROUNDS = [0, 1, 9, 10, 20, 40, 78, 100, 177, 200, 227, 236, 250, 255];

function outcomes(bodies) {
  const results = [];

  for (const [name, reach] of Object.entries(SHIPPED_HITS)) {
    for (const body of bodies) {
      for (const attackerGround of GROUNDS) {
        const attacker = { groundRow: attackerGround };

        for (const targetGround of GROUNDS) {
          const target = { pose: body, groundRow: targetGround };

          results.push([
            name,
            attackerGround,
            targetGround,
            reachesInHeight(attacker, target, reach),
          ]);
        }
      }
    }
  }

  return results;
}

test('vertical hit reach near the top and bottom of the picture', () => {
  const player = unitPoses[UnitKind.Player].poses;
  const bodies = [
    player.FightingStance,
    player.GrabLeanBack,
    unitPoses[UnitKind.Thug].poses.WalkLongStride,
  ];
  const results = outcomes(bodies);
  const hash = createHash('sha256').update(JSON.stringify(results)).digest('hex');

  const acrossTheEdge = results.filter(
    ([, attacker, target, hit]) =>
      hit && ((attacker < 60 && target > 200) || (attacker > 200 && target < 60)),
  );

  assert.deepEqual(acrossTheEdge, [], 'a hit at one edge reaches no body at the other');
  assert.ok(results.some(([, , , hit]) => !hit));
  assert.equal(hash, '22a65419830589dcbd3cc8e36d7c7be889ea963f8f2e8dbe796e78ccfd9cdfdb');
});
