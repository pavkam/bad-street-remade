import { basketBaller } from '../actors/basket-baller.js';
import { bulldog } from '../actors/bulldog.js';
import { fatty } from '../actors/fatty.js';
import { granny } from '../actors/granny.js';
import { mafioso } from '../actors/mafioso.js';
import { motorcyclist } from '../actors/motorcyclist.js';
import { scalper } from '../actors/scalper.js';
import { fromLeft, fromRight, repeatedFromRight, slowFromRight } from '../actors/entry.js';
import posterWalls from '../../assets/graphics/panoramas/poster-walls.png';
import posterWallsFinalEncounter from '../../assets/graphics/panoramas/poster-walls-final-encounter.png';
import { Street } from './street.js';

const slowMafiosoWave = 23.61;
const mafiosoCheckpointFight = 40.34;
const bulldogAndRepeatedMafiosi = 64.38;
const basketBallerFight = 73.82;
const motorcyclistFinale = 94.42;

export const fifthStreet = new Street({
  id: 5,
  nextId: 6,
  timeLimitSeconds: 150,
  enemyReach: 64,
  strikes: { family: 'jumpKick', sweep: true },
  panorama: posterWalls,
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

        yield* scene.fightCheckpointGuard(basketBaller.cast, {
          guard: 'Basket baller checkpoint guard',
          cleared: 'Clear the basket baller',
        });
        // Stragglers time out and a scalper follows before the checkpoint is earned.
        scene.resumeScrolling();
        scene.triggerEnemyTimeouts();
        yield scene.spawn(scalper.cast, 'Checkpoint scalper');
      },
    },
    {
      at: 56.65,
      panorama: posterWallsFinalEncounter,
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
