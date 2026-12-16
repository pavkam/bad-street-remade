import { completionOfByte } from './adapters/stage-completion.mjs';
import { kindNumber } from './adapters/recorded/kind-numbers.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnBehavior } from '../dist/game/actors/action.js';
import { street } from '../dist/street.js';
import { streetById } from '../dist/game/streets/street.js';
import { ORIGINAL_STREETS } from '../dist/scenarios/original-streets.js';
import { GameComponents } from '../dist/game/components.js';
import { granny } from '../dist/game/actors/granny/granny.js';
import { mafioso } from '../dist/game/actors/mafioso/mafioso.js';
import { tenthStreet } from '../dist/scenarios/street-ten.js';
import { enterAuthoredStreet, runSession } from './adapters/street-game-fixture.mjs';
import { activeEncounter } from './adapters/engine-views.mjs';

// A street authored as one value. It borrows the sixth street's panorama and cast, follows the
// tenth street and hands on to the sixth.
function* playSyntheticStreet(scene) {
  yield scene.spawn(mafioso.cast, 'Margin mafioso', {
    from: 'right',
    behavior: SpawnBehavior.MarginApproach,
  });
  yield scene.spawn(mafioso.cast, 'Rushing mafioso', {
    from: 'left',
    behavior: SpawnBehavior.FastApproach,
  });
  yield scene.spawn(granny.cast, 'Granny', { from: 'right' });
  scene.triggerEnemyTimeouts();
}

const syntheticStreet = street({
  id: 11,
  nextId: 6,
  timeLimitSeconds: 90,
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'combination', sweep: true },
  panorama: 'grey-stoops',
  checkpoints: [
    { play: playSyntheticStreet },
    { at: 34.48, timePenaltySeconds: 30, play: playSyntheticStreet },
  ],
});

const streets = [
  ...ORIGINAL_STREETS.map((original) =>
    original === tenthStreet ? { ...tenthStreet, nextId: 11 } : original,
  ),
  syntheticStreet,
];

test('a street added to the list is found by its id and the original list is unchanged', () => {
  assert.equal(ORIGINAL_STREETS.length, 10);
  assert.equal(streets.length, 11);
  assert.equal(streetById(streets, 11), syntheticStreet);
  assert.equal(streetById(streets, 10).nextId, 11);
});

for (const [checkpoint, advance] of [
  [0, true],
  [1, false],
]) {
  test(`synthetic street 11 checkpoint ${checkpoint} ${advance ? 'plays on to street 6' : 'restarts after death'}`, async () => {
    let entries = 0;
    let frame = 0;
    let enemies = 0;

    await runSession(
      (name, game) => {
        const { session, stage, entities } = game.components;

        if (entries === 0) {
          enterAuthoredStreet(name, game, { checkpoint });
        }

        if (name === 'stage.enter') {
          entries++;
          const variant = entries === 2 && advance ? 6 : 11;

          assert.equal(session.active.streetId, variant);
          assert.equal(activeEncounter(stage).street.id, variant);
          assert.equal(session.active.checkpoint, checkpoint);

          return entries === 2;
        }

        if (name === 'stage.frame.after') {
          frame++;
          enemies = Math.max(
            enemies,
            entities.items.filter((actor) => actor.role !== undefined && kindNumber(actor.role) > 1)
              .length,
          );

          if (frame === 60) {
            assert.ok(enemies > 0, 'the synthetic street spawned its cast');

            if (advance) {
              session.active.completion = completionOfByte(0);
            } else {
              entities.player.health = 0;
            }
          }
        }
      },
      { streets },
    );
  });
}

test('finishing street 10 enters the synthetic street, which loops to street 6', () => {
  const game = new GameComponents(() => 0, { streets });

  game.session.active.streetId = 10;
  assert.deepEqual(game.session.advanceStageState(), { streetId: 11 });
  assert.deepEqual(game.session.advanceStageState(), { streetId: 6 });
});

// The engine earns a restart point when a stretch that is not the last ends: a stage opened at
// restart point n has earned n + 1 once its first stretch is over, whatever the street's script says;
// the last stretch earns none. A restart point the street does not list opens as the opening does,
// and the point it earns is counted from there (street 6 entered at a third point earns its second).
const instantStretch = { *play() {} };
const unlistedStreet = {
  ...syntheticStreet,
  id: 12,
  checkpoints: [instantStretch, { ...instantStretch, at: 34.48, timePenaltySeconds: 30 }],
  unlistedRestartPoint: { timePenaltySeconds: 0 },
};

for (const [checkpoint, earned] of [
  [0, 1],
  [1, 1],
  [2, 1],
]) {
  test(`the synthetic street entered at restart point ${String(checkpoint)} has earned point ${String(earned)} when its first stretch is over`, async () => {
    let frame = 0;
    let reached;

    await runSession(
      (name, game) => {
        if (frame === 0) {
          enterAuthoredStreet(name, game, { streetId: unlistedStreet.id, checkpoint });
        }

        if (name === 'stage.frame.after' && ++frame === 60) {
          reached = game.components.session.active.checkpoint;

          return true;
        }
      },
      { streets: [...streets, unlistedStreet] },
    );

    assert.equal(reached, earned);
  });
}

test('a street that names a cast the game does not have is refused when the game is built', () => {
  const stranger = { entries: { right: {} } };
  const strangerStreet = street({
    ...syntheticStreet,
    id: 13,
    checkpoints: [
      {
        *play(scene) {
          yield scene.spawn(mafioso.cast, 'Margin mafioso', { from: 'right' });
          yield scene.spawn(stranger, 'Unregistered visitor');
        },
      },
    ],
  });

  assert.throws(
    () => new GameComponents(undefined, { streets: [...ORIGINAL_STREETS, strangerStreet] }),
    /Street 13 spawns "Unregistered visitor", a cast the game does not have/,
  );
});
