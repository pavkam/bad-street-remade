import { basketBaller } from '../actors/basket-baller.js';
import { fatty } from '../actors/fatty.js';
import { granny } from '../actors/granny.js';
import { mafioso } from '../actors/mafioso.js';
import { motorcyclist } from '../actors/motorcyclist.js';
import { scalper } from '../actors/scalper.js';
import { fromRight, marginFromRight, repeatedFromRight } from '../actors/entry.js';
import duskPosterWalls from '../../assets/graphics/panoramas/dusk-poster-walls.png';
import duskPosterWallsFinalEncounter from '../../assets/graphics/panoramas/dusk-poster-walls-final-encounter.png';
import { Street } from './street.js';

const basketBallerWave = 21.46;
const motorcyclistFight = 40.34;
const motorcyclistWave = 42.49;
const basketBallerFight = 73.82;
const motorcyclistFinale = 93.56;

export const tenthStreet = new Street({
  id: 10,
  nextId: 6,
  timeLimitSeconds: 150,
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'jumpKick', sweep: false },
  panorama: duskPosterWalls,
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'Opening mafioso', repeatedFromRight);
        yield scene.spawn(granny.cast, 'Opening granny', fromRight);
        yield* scene.arriveAt(basketBallerWave);
        yield scene.spawn(basketBaller.cast, 'Basket baller');
        do {
          yield scene.spawn(mafioso.cast, 'Margin mafioso wave', marginFromRight);
        } while (yield scene.repeatThrough(motorcyclistFight));

        yield* scene.fightCheckpointGuard(motorcyclist.cast, {
          guard: 'Checkpoint motorcyclist',
          cleared: 'Clear the motorcyclist',
        });
        // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
        scene.resumeScrolling();
        yield scene.spawn(scalper.cast, 'Checkpoint scalper');
      },
    },
    {
      at: 23.18,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.arriveAt(motorcyclistWave);
        do {
          yield scene.spawn(motorcyclist.cast, 'Motorcyclist wave');
        } while (yield scene.repeatThrough(basketBallerFight));

        scene.pauseScrolling();
        yield scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
        yield scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
        yield scene.spawn(basketBaller.cast, 'Basket baller checkpoint guard');
        yield scene.waitForEnemies(basketBaller.cast, 'Clear the basket baller');
        // Stragglers time out after scrolling resumes, and the checkpoint is earned last.
        scene.resumeScrolling();
        scene.triggerEnemyTimeouts();
      },
    },
    {
      at: 56.65,
      panorama: duskPosterWallsFinalEncounter,
      timePenaltySeconds: 40,
      // The last gate holds ten columns early.
      gate: 95.71,
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'Final mafioso', repeatedFromRight);
        yield scene.spawn(granny.cast, 'Final granny', fromRight);
        do {
          yield scene.spawn(motorcyclist.cast, 'Motorcyclist wave');
        } while (yield scene.repeatThrough(motorcyclistFinale));

        yield scene.spawn(basketBaller.cast, 'Final basket baller');
        yield scene.spawn(fatty.cast, 'Final fatty');
        yield scene.spawn(mafioso.cast, 'Final repeated mafioso', repeatedFromRight);
        yield scene.spawn(mafioso.cast, 'Final margin mafioso', marginFromRight);
        yield scene.spawn(motorcyclist.cast, 'First closing motorcyclist');
        yield scene.spawn(motorcyclist.cast, 'Second closing motorcyclist');
      },
    },
  ],
});
