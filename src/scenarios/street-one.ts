import { bulldog } from '../game/actors/bulldog/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  patrolFromLeft,
  patrolFromRight,
  rushFromRight,
  slowFromRight,
  street,
} from '../street.js';

// The opening fills 40 world columns. Each following column brings one more street column into view.
const reinforcements = 43.1;
const grannyPair = 51.72;
const patrol = 60.34;
const checkpointFight = 68.97;
const returningPatrol = 77.59;
const finalWave = 86.21;

export const firstStreet = street({
  id: 1,
  nextId: 2,
  timeLimitSeconds: 160,
  // World units (before the margin) within which enemies act on the player.
  // The shortest reach of the ten streets: the first street's enemies engage from 54 units.
  enemyReach: 54,
  fastMomentum: false,
  strikes: { family: 'combination', sweep: true },
  panorama: 'grey-stoops',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso, 'First opponent', fromRight);
        yield scene.waitPast(reinforcements);
        yield scene.spawn(mafioso, 'Reinforcement', fromRight);
        yield* arriveAt(scene, grannyPair);
        yield scene.spawn(mafioso, 'Mafioso with granny', fromRight);
        yield scene.spawn(granny, 'Granny', fromRight);
        yield* arriveAt(scene, patrol);
        yield scene.spawn(mafioso, 'Patrol', patrolFromRight);
        yield* arriveAt(scene, checkpointFight);
        scene.pauseScrolling();
        yield scene.spawn(mafioso, 'Checkpoint guard', rushFromRight);
        yield scene.waitForEnemies(mafioso, 'Clear the checkpoint', fromRight);
        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(mafioso, 'First opponent after checkpoint', fromRight);
        yield scene.waitPast(returningPatrol);
        yield scene.spawn(mafioso, 'Returning patrol', patrolFromLeft);
        yield* arriveAt(scene, finalWave);
        yield scene.spawn(granny, 'Granny with bulldog', fromLeft);
        yield scene.spawn(mafioso, 'Mafioso with bulldog', fromRight);
        yield scene.spawn(bulldog, 'Bulldog');
        yield scene.waitForEnemies(bulldog, 'Clear the bulldog');
        yield scene.spawn(mafioso, 'Last opponent', slowFromRight);
      },
    },
  ],
});
