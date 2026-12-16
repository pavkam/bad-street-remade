import { bulldog } from '../game/actors/bulldog/spawn.js';
import { fatty } from '../game/actors/fatty/spawn.js';
import { gorilla } from '../game/actors/gorilla/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  marginFromRight,
  patrolling,
  rushFromLeft,
  rushFromRight,
  slowFromRight,
  street,
} from '../street.js';

// Each landmark is named for the encounter it releases. The opening, the second encounter
// and the final stretch each have their own run of landmarks.
const grannyAndGorilla = 21.19;
const gorillaAmbush = 25.42;
const bulldogAmbush = 29.66;
const secondGrannyAndGorilla = 33.9;
const lastGorillaBeforeKarate = 38.14;
const karateFight = 42.8;
const bulldogAndGranny = 63.56;
const marginMafioso = 67.8;
const bulldogAndSlowMafioso = 78.39;
const fattyFight = 82.2;
const finalGranny = 88.98;
const slowMafiosoWave = 93.22;
const finalMarginMafioso = 95.34;
const finalFatty = 97.46;

export const fourthStreet = street({
  id: 4,
  nextId: 5,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: false,
  strikes: { family: 'heldLinked', sweep: true },
  panorama: 'brick-shopfronts',
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso, 'Opening rush', rushFromLeft);
        yield scene.spawn(gorilla, 'Opening gorilla');
        yield* arriveAt(scene, grannyAndGorilla);
        yield scene.spawn(granny, 'Granny', fromRight);
        yield scene.spawn(gorilla, 'Gorilla with granny');
        yield* arriveAt(scene, gorillaAmbush);
        yield scene.spawn(gorilla, 'Gorilla ambush');
        yield scene.waitPast(bulldogAmbush);
        yield scene.spawn(bulldog, 'Bulldog ambush');
        yield* arriveAt(scene, secondGrannyAndGorilla);
        yield scene.spawn(granny, 'Second granny', fromRight);
        yield scene.spawn(gorilla, 'Gorilla with second granny');
        yield* arriveAt(scene, lastGorillaBeforeKarate);
        yield scene.spawn(gorilla, 'Last gorilla before the karate guy');
        yield* arriveAt(scene, karateFight);
        yield* fightCheckpointGuard(scene, karateGuy, {
          guard: 'Karate checkpoint guard',
          cleared: 'Clear the karate guy',
        });
        // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
        scene.resumeScrolling();
        yield scene.spawn(scalper, 'Checkpoint scalper', patrolling);
        scene.advanceCheckpoint();
      },
    },
    {
      at: 25.85,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(granny, 'Checkpoint granny', fromLeft);
        do {
          yield scene.spawn(gorilla, 'Gorilla wave');
        } while (yield scene.repeatThrough(bulldogAndGranny));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(bulldog, 'Bulldog');
        yield scene.spawn(granny, 'Granny with bulldog', fromLeft);
        yield* arriveAt(scene, marginMafioso);
        yield scene.spawn(mafioso, 'Margin mafioso', marginFromRight);
        do {
          yield scene.spawn(mafioso, 'Mafioso wave', rushFromRight);
        } while (yield scene.repeatThrough(bulldogAndSlowMafioso));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(bulldog, 'Bulldog with slow mafioso');
        yield scene.spawn(mafioso, 'Slow mafioso', slowFromRight);
        yield* arriveAt(scene, fattyFight);
        scene.pauseScrolling();
        yield scene.spawn(gorilla, 'Gorilla beside the fatty');
        yield scene.spawn(fatty, 'Fatty checkpoint guard');
        yield scene.waitForEnemies(fatty, 'Clear the fatty');
        scene.resumeAtNextCheckpoint();
      },
    },
    {
      at: 65.25,
      timePenaltySeconds: 40,
      *play(scene) {
        yield scene.spawn(scalper, 'Final scalper');
        yield scene.spawn(mafioso, 'Final rush', rushFromRight);
        yield scene.waitPast(finalGranny);
        yield scene.spawn(granny, 'Final granny', fromRight);
        yield scene.waitPast(slowMafiosoWave);
        do {
          yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(finalMarginMafioso));

        yield scene.spawn(mafioso, 'Final margin mafioso', marginFromRight);
        yield scene.waitPast(finalFatty);
        yield scene.spawn(fatty, 'Final fatty');
      },
    },
  ],
});
