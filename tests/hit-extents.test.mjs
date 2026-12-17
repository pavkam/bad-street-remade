import assert from 'node:assert/strict';
import { SHIPPED_HITS } from './adapters/shipped-hits.mjs';
import { createHash } from 'node:crypto';
import { UnitKind } from '../dist/units/kinds.js';
import test from 'node:test';
import { unitPoses } from '../dist/units/families.js';
import { Game } from '../dist/game/game.js';

// A hit's vertical reach is measured from the attacker's ground and compared with the target's hurt
// body. Heights are a byte, so a body or a reach near the top of the picture wraps: a hit at the top
// edge reaches a target whose body wraps to the bottom edge. This pins that behaviour as it is today
// with one hash over every hit, every ground of attacker and target around both wrap points, and the
// hurt bodies of three drawings. Change it only with a reason stated in the commit.
const GROUNDS = [0, 1, 9, 10, 20, 40, 78, 100, 177, 200, 227, 236, 250, 255];

function outcomes(game, bodies) {
  const [attacker, target] = game.slots.items;
  const results = [];

  // In the order the game's table of hits had, which the digest was taken in.
  for (const [name, reach] of Object.entries(SHIPPED_HITS)) {

    for (const body of bodies) {
      target.seen.pose = body;

      for (const attackerGround of GROUNDS) {
        attacker.seen.groundRow = attackerGround;

        for (const targetGround of GROUNDS) {
          target.seen.groundRow = targetGround;
          results.push([
            name,
            attackerGround,
            targetGround,
            game.combat.reach.reachesInHeight(game.slots.at(0), game.slots.at(1), reach),
          ]);
        }
      }
    }
  }

  return results;
}

test('vertical hit reach near the top and bottom of the picture, as it is today', () => {
  const game = new Game({ randomInteger: () => 0 });
  const player = unitPoses[UnitKind.Player].poses;
  const bodies = [player.Ready, player.StrikeRecoil, unitPoses[UnitKind.Mafioso].poses.WalkWide];
  const results = outcomes(game, bodies);
  const hash = createHash('sha256').update(JSON.stringify(results)).digest('hex');

  const acrossTheEdge = results.filter(
    ([, attacker, target, hit]) =>
      hit && ((attacker < 60 && target > 200) || (attacker > 200 && target < 60)),
  );

  assert.ok(
    acrossTheEdge.length > 0,
    'a hit at one edge of the picture reaches a body at the other',
  );
  assert.ok(results.some(([, , , hit]) => !hit));
  assert.equal(hash, 'f6555d62e0b53c3bb1ccf157a9b24aa515bc6f6218970e05cff32b46079c6fb0');
});
