import { completionOfByte } from './adapters/stage-completion.mjs';
import { kindNumber } from './adapters/recorded/kind-numbers.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnBehavior } from '../dist/game/actors/action.js';
import { StreetRegistry } from '../dist/game/streets/registry.js';
import { ORIGINAL_SCENARIOS } from '../dist/scenarios/original-streets.js';
import { STREET_DEFINITIONS } from './adapters/shipped.mjs';
import { GameComponents } from '../dist/game/components.js';
import { granny } from '../dist/game/actors/granny/spawn.js';
import { mafioso } from '../dist/game/actors/mafioso/spawn.js';
import { sixthStreet } from '../dist/scenarios/street-six.js';
import { tenthStreet } from '../dist/scenarios/street-ten.js';
import { runSession } from './adapters/street-game-fixture.mjs';
import { GREY_STOOPS } from '../dist/scenarios/sceneries.js';
import { activeEncounter } from './adapters/engine-views.mjs';

// A street authored from a definition and a scenario alone. It borrows the sixth street's
// panorama and cast, follows the tenth street and hands on to the sixth.
const syntheticStreet = {
  id: 11,
  nextId: 6,
  timeLimitSeconds: 90,
  enemyReach: 64,
  fastMomentum: true,
  scenery: GREY_STOOPS,
  colors: sixthStreet.colors,
};

function* playSyntheticStreet(scene) {
  yield scene.spawnPlayer('Enter the synthetic street');
  yield scene.spawn(mafioso, 'Margin mafioso', {
    from: 'right',
    behavior: SpawnBehavior.MarginApproach,
  });
  yield scene.spawn(mafioso, 'Rushing mafioso', {
    from: 'left',
    behavior: SpawnBehavior.FastApproach,
  });
  yield scene.spawn(granny, 'Granny', { from: 'right' });
  scene.triggerEnemyTimeouts();
}

const streets = new StreetRegistry([
  ...ORIGINAL_SCENARIOS.map((scenario) =>
    scenario.definition === tenthStreet
      ? { ...scenario, definition: { ...tenthStreet, nextId: 11 } }
      : scenario,
  ),
  {
    definition: syntheticStreet,
    entries: ['opening', 'second-encounter'],
    play: playSyntheticStreet,
  },
]);

test('the original registry is unchanged by adding a street to another one', () => {
  assert.equal(STREET_DEFINITIONS.length, 10);
  assert.equal(streets.definitions.length, 11);
  assert.equal(streets.definition(11), syntheticStreet);
  assert.equal(streets.definition(10).nextId, 11);
});

for (const graphics of ['cga', 'ega']) {
  for (const [checkpoint, advance] of [
    [0, true],
    [1, false],
  ]) {
    test(`${graphics}: synthetic level 11 checkpoint ${checkpoint} ${advance ? 'plays on to level 6' : 'restarts after death'}`, async () => {
      let entries = 0;
      let frame = 0;
      let enemies = 0;

      await runSession(
        graphics,
        (name, game) => {
          const { session, stage, entities } = game.components;

          if (name === 'menu.ready') {
            game.keyboard.press('Digit4', '4');
          }

          if (name === 'stage.setup' && entries === 0) {
            Object.assign(session.active, {
              streetId: 11,
              checkpoint,
              completion: completionOfByte(250),
              stageNumber: 10,
            });
          }

          if (name === 'stage.enter') {
            entries++;
            const variant = entries === 2 && advance ? 6 : 11;

            assert.equal(session.active.streetId, variant);
            assert.equal(activeEncounter(stage).definition.id, variant);
            assert.equal(session.active.checkpoint, checkpoint);

            return entries === 2;
          }

          if (name === 'stage.frame.after') {
            frame++;
            enemies = Math.max(
              enemies,
              entities.items.filter(
                (actor) => actor.role !== undefined && kindNumber(actor.role) > 1,
              ).length,
            );

            if (frame === 60) {
              assert.ok(enemies > 0, 'the synthetic street spawned its cast');

              if (advance) {
                session.active.completion = completionOfByte(0);
              } else {
                entities.items[entities.playerEntitySlot].health = 0;
              }
            }
          }
        },
        { streets },
      );
    });
  }
}

test('finishing street 10 enters the synthetic street, which loops to street 6', () => {
  const game = new GameComponents(() => 0, { streets });

  game.session.active.streetId = 10;
  assert.deepEqual(game.session.advanceStageState(), { streetId: 11 });
  assert.deepEqual(game.session.advanceStageState(), { streetId: 6 });
});
