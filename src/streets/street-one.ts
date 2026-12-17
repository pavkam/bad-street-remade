import { CombinationStrike, ForwardStrike, Sweep } from '../units/player/actions/index.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { granny } from '../units/enemies/granny.js';
import { mafioso } from '../units/enemies/mafioso.js';
import {
  fromLeft,
  fromRight,
  patrolFromLeft,
  patrolFromRight,
  rushFromRight,
  slowFromRight,
} from './entry.js';
import streetPicture from '../../assets/graphics/panoramas/street-1.png';
import { Street } from './street.js';

// The opening fills 40 world columns. Each following column brings one more street column into view.

export const firstStreet = new Street({
  id: 1,
  nextId: 2,
  timeLimitSeconds: 160,
  // The shortest reach of the ten streets: the first street's enemies engage from 54 units.
  enemyReach: 54,
  attacks: { up: CombinationStrike, forward: ForwardStrike, back: Sweep },
  panorama: streetPicture,
  marks: [
    { id: 'reinforcements', percent: 43.1 },
    { id: 'granny-pair', percent: 51.72 },
    { id: 'patrol', percent: 60.34 },
    { id: 'checkpoint-fight', percent: 68.97 },
    { id: 'returning-patrol', percent: 77.59 },
    { id: 'final-wave', percent: 86.21 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(mafioso.cast, 'First opponent', fromRight);
        yield scene.waitPast('reinforcements');
        yield* scene.spawn(mafioso.cast, 'Reinforcement', fromRight);
        yield* scene.arriveAt('granny-pair');
        yield* scene.spawn(mafioso.cast, 'Mafioso with granny', fromRight);
        yield* scene.spawn(granny.cast, 'Granny', fromRight);
        yield* scene.arriveAt('patrol');
        yield* scene.spawn(mafioso.cast, 'Patrol', patrolFromRight);
        yield* scene.arriveAt('checkpoint-fight');
        yield* scene.focus('Checkpoint guard', function* (focus) {
          yield* focus.spawn(mafioso.cast, 'Checkpoint guard', rushFromRight);
          yield focus.waitForEnemies(mafioso.cast, 'Clear the checkpoint', fromRight);
        });
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(mafioso.cast, 'First opponent after checkpoint', fromRight);
        yield scene.waitPast('returning-patrol');
        yield* scene.spawn(mafioso.cast, 'Returning patrol', patrolFromLeft);
        yield* scene.arriveAt('final-wave');
        yield* scene.spawn(granny.cast, 'Granny with bulldog', fromLeft);
        yield* scene.spawn(mafioso.cast, 'Mafioso with bulldog', fromRight);
        yield* scene.spawn(bulldog.cast, 'Bulldog');
        yield scene.waitForEnemies(bulldog.cast, 'Clear the bulldog');
        yield* scene.spawn(mafioso.cast, 'Last opponent', slowFromRight);
      },
    },
  ],
});
