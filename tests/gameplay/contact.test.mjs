import assert from 'node:assert/strict';
import test from 'node:test';
import { Facing } from '../../dist/units/facing.js';
import { step } from '../../dist/units/shared/frames.js';
import { unitKinds } from '../adapters/shipped.mjs';
import { liveFight, visibleGap } from '../adapters/live-fight.mjs';

/** Clear space at which a blow may still land: a boot's width, less than a turn of an opponent's stride. */
const TOUCHING = 10;

// Most blows bring the victim to the fist (`contactAhead`), which closes a small gap. The flying kick leaves
// him where he stands, so the boot itself has to be there.
test('only the flying kick leaves its victim where he stands', () => {
  const still = Object.entries(unitKinds.player.hits)
    .filter(([, { contactAhead }]) => contactAhead === undefined)
    .map(([name]) => name);

  assert.deepEqual(still, ['jumpKick']);
});

for (const [bearing, facing] of Object.entries({ right: Facing.Right, left: Facing.Left })) {
  test(`a flying kick to the ${bearing} lands where the boot reaches a standing thug`, async () => {
    const ahead = facing === Facing.Right ? 1 : -1;
    let contacts = 0;

    for (let distance = 10; distance <= 130; distance += 2) {
      const fight = await liveFight({
        streetIndex: 4,
        playerX: 160,
        facing,
        cast: [
          {
            preset: 'thug-from-right',
            x: 160 + ahead * distance,
            facing: facing === Facing.Right ? Facing.Left : Facing.Right,
            *move(unit) {
              for (;;) {
                yield unit.presentFrame(
                  step(unitKinds.thug.poses.poses.WalkFeetTogether, {
                    milliseconds: 2000,
                    stop: true,
                  }),
                );
              }
            },
          },
        ],
      });
      let first;

      for (let turn = 0; turn < 14 && !first; turn++) {
        for (const strike of await fight.turn(['up', 'attack'])) {
          first ??= strike.landed ? strike : undefined;
        }
      }

      if (first) {
        contacts++;

        const gap = visibleGap(first.by, first.others[0]);

        assert.ok(gap <= TOUCHING, `${gap} units of clear space at a distance of ${distance}`);
      }
    }

    assert.ok(contacts > 15, `the kick still has a useful reach (${contacts} distances)`);
  });
}
