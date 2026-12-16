import { fatty } from '../game/actors/fatty/spawn.js';
import { gorilla } from '../game/actors/gorilla/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  marginFromRight,
  patrolling,
  slowFromRight,
  street,
} from '../street.js';

const openingMafiosoWave = 40.54;
const gorillaFight = 68.92;
const secondMafiosoWave = 81.08;
const closingGorilla = 97.3;

export const seventhStreet = street({
  id: 7,
  nextId: 9,
  timeLimitSeconds: 130,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'repeated', sweep: false },
  panorama: 'brick-rowhouses',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(granny, 'Opening granny', fromRight);
        yield scene.spawn(granny, 'Second opening granny', fromLeft);
        yield* arriveAt(scene, openingMafiosoWave);
        do {
          yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(gorillaFight));

        scene.pauseScrolling();
        yield scene.spawn(gorilla, 'Checkpoint gorilla', patrolling);
        // Mafiosi keep arriving for as long as the gorilla is alive.
        do {
          yield scene.spawn(mafioso, 'Margin mafioso', marginFromRight);
        } while (yield scene.repeatWhileEnemiesRemain(gorilla, 'Gorilla reinforcements'));

        scene.triggerEnemyTimeouts();
        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 41.89,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(scalper, 'Checkpoint scalper');
        yield scene.spawn(granny, 'Checkpoint granny', fromRight);
        yield* arriveAt(scene, secondMafiosoWave);
        do {
          yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(closingGorilla));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(gorilla, 'Closing gorilla', patrolling);
        yield scene.spawn(fatty, 'Closing fatty');
        yield scene.spawn(granny, 'Closing granny', fromLeft);
      },
    },
  ],
});
