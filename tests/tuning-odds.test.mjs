import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { GameParameters } from '../dist/game/parameters.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';

// Every tuned odds, beside the draw threshold it was before it was written as percent (the pins
// derive the same number from the tuning, so this table is the independent check). A decision was
// "the draw (0 to 199) is at least the threshold".
const RECORDED_THRESHOLDS = {
  mafioso: {
    nearAttack: { declinePercent: 110 },
    patrol: { keepHeadingPercent: 50, attackPercent: 90, skipSecondStrikePercent: 160 },
    slowAttack: { skipRepeatsPercent: 50 },
    briefInterruption: { skipFlinchPercent: 150 },
  },
  scalper: { playerEncounter: { skipBombPercent: 150 } },
  gorilla: { boundaryApproach: { jumpAgainPercent: 100 } },
  karate: { nearAttack: { rollInsteadPercent: 190 } },
  bulldog: { nearAttack: { skipBarkPercent: 50 } },
  granny: { rewardCheck: { showOffPercent: 198 } },
  'basket-baller': { patrol: { throwAtOncePercent: 20 } },
};

test('every percent is the draw threshold it replaced', async () => {
  let checked = 0;

  for (const [family, groups] of Object.entries(RECORDED_THRESHOLDS)) {
    const tuning =
      GameParameters.enemies[family.replace(/-(\w)/g, (_, letter) => letter.toUpperCase())];

    for (const [group, fields] of Object.entries(groups)) {
      for (const [name, threshold] of Object.entries(fields)) {
        assert.equal(200 - tuning[group][name] * 2, threshold, `${family} ${group} ${name}`);
        checked++;
      }
    }
  }

  assert.equal(checked, 12);
});

test('chance(percent) is the draw being at least 200 - 2 * percent, one draw each', () => {
  for (const percent of [0, 1, 5, 20, 25, 45, 50, 55, 75, 90, 99, 100]) {
    for (let draw = 0; draw < 200; draw++) {
      const requested = [];
      const game = new GameComponents((limit) => {
        requested.push(limit);

        return draw;
      });

      game.entityAssets.resetEntityPool();
      game.entityAssets.initializeEntityFromDescriptor(game.entities.slot(0), SpawnPreset.Player);
      game.entityAssets.initializeEntityFromDescriptor(
        game.entities.slot(1),
        SpawnPreset.MafiosoFromRight,
      );

      const actor = game.actors.get(1);

      assert.equal(actor.chance(percent), draw >= 200 - percent * 2, `${percent} at ${draw}`);
      assert.deepEqual(requested.slice(-1), [200]);
    }
  }
});
