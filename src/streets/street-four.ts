import { bulldog } from '../actors/bulldog.js';
import { fatty } from '../actors/fatty.js';
import { gorilla } from '../actors/gorilla.js';
import { granny } from '../actors/granny.js';
import { karateGuy } from '../actors/karate-guy.js';
import { mafioso } from '../actors/mafioso.js';
import { scalper } from '../actors/scalper.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  patrolling,
  rushFromLeft,
  rushFromRight,
  slowFromRight,
} from '../actors/entry.js';
import brickShopfronts from '../../assets/graphics/panoramas/brick-shopfronts.png';
import { Street } from './street.js';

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

export const fourthStreet = new Street({
  id: 4,
  nextId: 5,
  timeLimitSeconds: 150,
  enemyReach: 64,
  strikes: { family: 'heldLinked', sweep: true },
  panorama: brickShopfronts,
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'Opening rush', rushFromLeft);
        yield scene.spawn(gorilla.cast, 'Opening gorilla');
        yield* scene.arriveAt(grannyAndGorilla);
        yield scene.spawn(granny.cast, 'Granny', fromRight);
        yield scene.spawn(gorilla.cast, 'Gorilla with granny');
        yield* scene.arriveAt(gorillaAmbush);
        yield scene.spawn(gorilla.cast, 'Gorilla ambush');
        yield scene.waitPast(bulldogAmbush);
        yield scene.spawn(bulldog.cast, 'Bulldog ambush');
        yield* scene.arriveAt(secondGrannyAndGorilla);
        yield scene.spawn(granny.cast, 'Second granny', fromRight);
        yield scene.spawn(gorilla.cast, 'Gorilla with second granny');
        yield* scene.arriveAt(lastGorillaBeforeKarate);
        yield scene.spawn(gorilla.cast, 'Last gorilla before the karate guy');
        yield* scene.arriveAt(karateFight);
        yield* scene.fightCheckpointGuard(karateGuy.cast, {
          guard: 'Karate checkpoint guard',
          cleared: 'Clear the karate guy',
        });
        // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
        scene.resumeScrolling();
        yield scene.spawn(scalper.cast, 'Checkpoint scalper', patrolling);
      },
    },
    {
      at: 25.85,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.spawn(granny.cast, 'Checkpoint granny', fromLeft);
        do {
          yield scene.spawn(gorilla.cast, 'Gorilla wave');
        } while (yield scene.repeatThrough(bulldogAndGranny));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(bulldog.cast, 'Bulldog');
        yield scene.spawn(granny.cast, 'Granny with bulldog', fromLeft);
        yield* scene.arriveAt(marginMafioso);
        yield scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
        do {
          yield scene.spawn(mafioso.cast, 'Mafioso wave', rushFromRight);
        } while (yield scene.repeatThrough(bulldogAndSlowMafioso));

        scene.triggerEnemyTimeouts();
        yield scene.spawn(bulldog.cast, 'Bulldog with slow mafioso');
        yield scene.spawn(mafioso.cast, 'Slow mafioso', slowFromRight);
        yield* scene.arriveAt(fattyFight);
        scene.pauseScrolling();
        yield scene.spawn(gorilla.cast, 'Gorilla beside the fatty');
        yield scene.spawn(fatty.cast, 'Fatty checkpoint guard');
        yield scene.waitForEnemies(fatty.cast, 'Clear the fatty');
        scene.resumeScrolling();
      },
    },
    {
      at: 65.25,
      timePenaltySeconds: 40,
      *play(scene) {
        yield scene.spawn(scalper.cast, 'Final scalper');
        yield scene.spawn(mafioso.cast, 'Final rush', rushFromRight);
        yield scene.waitPast(finalGranny);
        yield scene.spawn(granny.cast, 'Final granny', fromRight);
        yield scene.waitPast(slowMafiosoWave);
        do {
          yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough(finalMarginMafioso));

        yield scene.spawn(mafioso.cast, 'Final margin mafioso', marginFromRight);
        yield scene.waitPast(finalFatty);
        yield scene.spawn(fatty.cast, 'Final fatty');
      },
    },
  ],
});
