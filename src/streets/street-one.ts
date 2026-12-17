import { bulldog } from '../actors/bulldog.js';
import { granny } from '../actors/granny.js';
import { mafioso } from '../actors/mafioso.js';
import {
  fromLeft,
  fromRight,
  patrolFromLeft,
  patrolFromRight,
  rushFromRight,
  slowFromRight,
} from '../actors/entry.js';
import greyStoops from '../../assets/graphics/panoramas/grey-stoops.png';
import greyStoopsSecondEncounter from '../../assets/graphics/panoramas/grey-stoops-second-encounter.png';
import { Street } from './street.js';

// The opening fills 40 world columns. Each following column brings one more street column into view.
const reinforcements = 43.1;
const grannyPair = 51.72;
const patrol = 60.34;
const checkpointFight = 68.97;
const returningPatrol = 77.59;
const finalWave = 86.21;

export const firstStreet = new Street({
  id: 1,
  nextId: 2,
  timeLimitSeconds: 160,
  // The shortest reach of the ten streets: the first street's enemies engage from 54 units.
  enemyReach: 54,
  strikes: { family: 'combination', sweep: true },
  panorama: greyStoops,
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'First opponent', fromRight);
        yield scene.waitPast(reinforcements);
        yield scene.spawn(mafioso.cast, 'Reinforcement', fromRight);
        yield* scene.arriveAt(grannyPair);
        yield scene.spawn(mafioso.cast, 'Mafioso with granny', fromRight);
        yield scene.spawn(granny.cast, 'Granny', fromRight);
        yield* scene.arriveAt(patrol);
        yield scene.spawn(mafioso.cast, 'Patrol', patrolFromRight);
        yield* scene.arriveAt(checkpointFight);
        scene.pauseScrolling();
        yield scene.spawn(mafioso.cast, 'Checkpoint guard', rushFromRight);
        yield scene.waitForEnemies(mafioso.cast, 'Clear the checkpoint', fromRight);
        scene.resumeScrolling();
      },
    },
    {
      at: 34.48,
      panorama: greyStoopsSecondEncounter,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'First opponent after checkpoint', fromRight);
        yield scene.waitPast(returningPatrol);
        yield scene.spawn(mafioso.cast, 'Returning patrol', patrolFromLeft);
        yield* scene.arriveAt(finalWave);
        yield scene.spawn(granny.cast, 'Granny with bulldog', fromLeft);
        yield scene.spawn(mafioso.cast, 'Mafioso with bulldog', fromRight);
        yield scene.spawn(bulldog.cast, 'Bulldog');
        yield scene.waitForEnemies(bulldog.cast, 'Clear the bulldog');
        yield scene.spawn(mafioso.cast, 'Last opponent', slowFromRight);
      },
    },
  ],
});
