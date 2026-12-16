import { basketBaller } from '../game/actors/basket-baller/spawn.js';
import { fatty } from '../game/actors/fatty/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { motorcyclist } from '../game/actors/motorcyclist/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { arriveAt, fromRight, marginFromRight, repeatedFromRight, street } from '../street.js';

const basketBallerWave = 21.46;
const motorcyclistFight = 40.34;
const motorcyclistWave = 42.49;
const basketBallerFight = 73.82;
const motorcyclistFinale = 93.56;

export const tenthStreet = street({
  id: 10,
  nextId: 6,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'jumpKick', sweep: false },
  panorama: 'poster-walls',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso, 'Opening mafioso', repeatedFromRight);
        yield scene.spawn(granny, 'Opening granny', fromRight);
        yield* arriveAt(scene, basketBallerWave);
        yield scene.spawn(basketBaller, 'Basket baller');
        do {
          yield scene.spawn(mafioso, 'Margin mafioso wave', marginFromRight);
        } while (yield scene.repeatThrough(motorcyclistFight));

        yield* fightCheckpointGuard(scene, motorcyclist, {
          guard: 'Checkpoint motorcyclist',
          cleared: 'Clear the motorcyclist',
        });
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
        yield* arriveAt(scene, motorcyclistWave);
        do {
          yield scene.spawn(motorcyclist, 'Motorcyclist wave');
        } while (yield scene.repeatThrough(basketBallerFight));

        scene.pauseScrolling();
        yield scene.spawn(mafioso, 'Margin mafioso', marginFromRight);
        yield scene.spawn(mafioso, 'Repeated mafioso', repeatedFromRight);
        yield scene.spawn(basketBaller, 'Basket baller checkpoint guard');
        yield scene.waitForEnemies(basketBaller, 'Clear the basket baller');
        // Stragglers time out after scrolling resumes, and the checkpoint is earned last.
        scene.resumeScrolling();
        scene.triggerEnemyTimeouts();
        scene.advanceCheckpoint();
      },
    },
    {
      at: 56.65,
      timePenaltySeconds: 40,
      // The last gate holds ten columns early.
      gate: 95.71,
      *play(scene) {
        yield scene.spawn(mafioso, 'Final mafioso', repeatedFromRight);
        yield scene.spawn(granny, 'Final granny', fromRight);
        do {
          yield scene.spawn(motorcyclist, 'Motorcyclist wave');
        } while (yield scene.repeatThrough(motorcyclistFinale));

        yield scene.spawn(basketBaller, 'Final basket baller');
        yield scene.spawn(fatty, 'Final fatty');
        yield scene.spawn(mafioso, 'Final repeated mafioso', repeatedFromRight);
        yield scene.spawn(mafioso, 'Final margin mafioso', marginFromRight);
        yield scene.spawn(motorcyclist, 'First closing motorcyclist');
        yield scene.spawn(motorcyclist, 'Second closing motorcyclist');
      },
    },
  ],
});
