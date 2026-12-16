import { basketBaller } from '../game/actors/basket-baller/spawn.js';
import { bulldog } from '../game/actors/bulldog/spawn.js';
import { fatty } from '../game/actors/fatty/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { motorcyclist } from '../game/actors/motorcyclist/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { fromLeft, fromRight, repeatedFromRight, slowFromRight, street } from '../street.js';

const slowMafiosoWave = 23.61;
const mafiosoCheckpointFight = 40.34;
const bulldogAndRepeatedMafiosi = 64.38;
const basketBallerFight = 73.82;
const motorcyclistFinale = 94.42;

export const fifthStreet = street({
  id: 5,
  nextId: 6,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: false,
  strikes: { family: 'jumpKick', sweep: true },
  panorama: 'poster-walls',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(fatty, 'Opening fatty');
        yield scene.spawn(mafioso, 'Opening mafioso', slowFromRight);
        yield scene.waitPast(slowMafiosoWave);
        scene.triggerEnemyTimeouts(mafioso, fromRight);
        do {
          yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(mafiosoCheckpointFight));

        scene.pauseScrolling();
        yield scene.spawn(mafioso, 'First checkpoint mafioso', repeatedFromRight);
        yield scene.spawn(mafioso, 'Second checkpoint mafioso', repeatedFromRight);
        yield scene.waitForEnemies(mafioso, 'Clear the mafiosi', fromRight);
        // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
        scene.resumeScrolling();
        yield scene.spawn(scalper, 'Checkpoint scalper');
        scene.advanceCheckpoint();
      },
    },
    {
      at: 23.18,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(granny, 'Checkpoint granny', fromLeft);
        do {
          yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(bulldogAndRepeatedMafiosi));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(bulldog, 'Bulldog');
        do {
          yield scene.spawn(mafioso, 'Repeated mafioso wave', repeatedFromRight);
        } while (yield scene.repeatThrough(basketBallerFight));

        yield* fightCheckpointGuard(scene, basketBaller, {
          guard: 'Basket baller checkpoint guard',
          cleared: 'Clear the basket baller',
        });
        // Stragglers time out and a scalper follows before the checkpoint is earned.
        scene.resumeScrolling();
        scene.triggerEnemyTimeouts();
        yield scene.spawn(scalper, 'Checkpoint scalper');
        scene.advanceCheckpoint();
      },
    },
    {
      at: 56.65,
      timePenaltySeconds: 40,
      // The last gate holds ten columns early.
      gate: 95.71,
      *play(scene) {
        yield scene.spawn(granny, 'Final granny', fromLeft);
        do {
          yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(motorcyclistFinale));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(motorcyclist, 'Final motorcyclist');
      },
    },
  ],
});
