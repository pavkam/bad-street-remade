import { basketBaller } from '../game/actors/basket-baller/basket-baller.js';
import { bulldog } from '../game/actors/bulldog/bulldog.js';
import { fatty } from '../game/actors/fatty/fatty.js';
import { granny } from '../game/actors/granny/granny.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
import { motorcyclist } from '../game/actors/motorcyclist/motorcyclist.js';
import { scalper } from '../game/actors/scalper/scalper.js';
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
  enemyReach: 64,
  strikes: { family: 'jumpKick', sweep: true },
  panorama: 'poster-walls',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(fatty.cast, 'Opening fatty');
        yield scene.spawn(mafioso.cast, 'Opening mafioso', slowFromRight);
        yield scene.waitPast(slowMafiosoWave);
        scene.triggerEnemyTimeouts(mafioso.cast, fromRight);
        do {
          yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(mafiosoCheckpointFight));

        scene.pauseScrolling();
        yield scene.spawn(mafioso.cast, 'First checkpoint mafioso', repeatedFromRight);
        yield scene.spawn(mafioso.cast, 'Second checkpoint mafioso', repeatedFromRight);
        yield scene.waitForEnemies(mafioso.cast, 'Clear the mafiosi', fromRight);
        // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
        scene.resumeScrolling();
        yield scene.spawn(scalper.cast, 'Checkpoint scalper');
        scene.advanceCheckpoint();
      },
    },
    {
      at: 23.18,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(granny.cast, 'Checkpoint granny', fromLeft);
        do {
          yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(bulldogAndRepeatedMafiosi));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(bulldog.cast, 'Bulldog');
        do {
          yield scene.spawn(mafioso.cast, 'Repeated mafioso wave', repeatedFromRight);
        } while (yield scene.repeatThrough(basketBallerFight));

        yield* fightCheckpointGuard(scene, basketBaller.cast, {
          guard: 'Basket baller checkpoint guard',
          cleared: 'Clear the basket baller',
        });
        // Stragglers time out and a scalper follows before the checkpoint is earned.
        scene.resumeScrolling();
        scene.triggerEnemyTimeouts();
        yield scene.spawn(scalper.cast, 'Checkpoint scalper');
        scene.advanceCheckpoint();
      },
    },
    {
      at: 56.65,
      timePenaltySeconds: 40,
      // The last gate holds ten columns early.
      gate: 95.71,
      *play(scene) {
        yield scene.spawn(granny.cast, 'Final granny', fromLeft);
        do {
          yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(motorcyclistFinale));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(motorcyclist.cast, 'Final motorcyclist');
      },
    },
  ],
});
