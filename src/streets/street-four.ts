import { extendedStrike, heldLinkedStrike, sweep } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { fatty } from '../units/enemies/fatty.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { karateGuy } from '../units/enemies/karate-guy.js';
import { mafioso } from '../units/enemies/mafioso.js';
import { scalper } from '../units/enemies/scalper.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  patrolling,
  rushFromLeft,
  rushFromRight,
  slowFromRight,
  street,
} from './engine/index.js';
import streetPicture from '../../assets/graphics/panoramas/street-4.png';

// Each mark is named for the encounter it releases. The opening, the second encounter
// and the final stretch each have their own run of marks.

export const fourthStreet = street({
  units: [mafioso, gorilla, granny, bulldog, karateGuy, scalper, fatty],
  timeLimitSeconds: 150,
  enemyReach: 64,
  attacks: { up: heldLinkedStrike, forward: extendedStrike, back: sweep },
  panorama: streetPicture,
  marks: [
    { id: 'granny-and-gorilla', percent: 21.19 },
    { id: 'gorilla-ambush', percent: 25.42 },
    { id: 'bulldog-ambush', percent: 29.66 },
    { id: 'second-granny-and-gorilla', percent: 33.9 },
    { id: 'last-gorilla-before-karate', percent: 38.14 },
    { id: 'karate-fight', percent: 42.8 },
    { id: 'bulldog-and-granny', percent: 63.56 },
    { id: 'margin-mafioso', percent: 67.8 },
    { id: 'bulldog-and-slow-mafioso', percent: 78.39 },
    { id: 'fatty-fight', percent: 82.2 },
    { id: 'final-granny', percent: 88.98 },
    { id: 'slow-mafioso-wave', percent: 93.22 },
    { id: 'final-margin-mafioso', percent: 95.34 },
    { id: 'final-fatty', percent: 97.46 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(mafioso, 'Opening rush', rushFromLeft);
        yield* scene.spawn(gorilla, 'Opening gorilla');
        yield* scene.arriveAt('granny-and-gorilla');
        yield* scene.spawn(granny, 'Granny', fromRight);
        yield* scene.spawn(gorilla, 'Gorilla with granny');
        yield* scene.arriveAt('gorilla-ambush');
        yield* scene.spawn(gorilla, 'Gorilla ambush');
        yield scene.waitPast('bulldog-ambush');
        yield* scene.spawn(bulldog, 'Bulldog ambush');
        yield* scene.arriveAt('second-granny-and-gorilla');
        yield* scene.spawn(granny, 'Second granny', fromRight);
        yield* scene.spawn(gorilla, 'Gorilla with second granny');
        yield* scene.arriveAt('last-gorilla-before-karate');
        yield* scene.spawn(gorilla, 'Last gorilla before the karate guy');
        yield* scene.arriveAt('karate-fight');
        yield* scene.focus('Karate checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(karateGuy, 'Karate checkpoint guard');

          yield focus.defeated(guard);
        });
        // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
        yield* scene.spawn(scalper, 'Checkpoint scalper', patrolling);
      },
    },
    {
      at: 25.85,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(granny, 'Checkpoint granny', fromLeft);
        do {
          yield* scene.spawn(gorilla, 'Gorilla wave');
        } while (yield scene.repeatThrough('bulldog-and-granny'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(bulldog, 'Bulldog');
        yield* scene.spawn(granny, 'Granny with bulldog', fromLeft);
        yield* scene.arriveAt('margin-mafioso');
        yield* scene.spawn(mafioso, 'Margin mafioso', marginFromRight);
        do {
          yield* scene.spawn(mafioso, 'Mafioso wave', rushFromRight);
        } while (yield scene.repeatThrough('bulldog-and-slow-mafioso'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(bulldog, 'Bulldog with slow mafioso');
        yield* scene.spawn(mafioso, 'Slow mafioso', slowFromRight);
        yield* scene.arriveAt('fatty-fight');
        yield* scene.focus('Gorilla beside the fatty', function* (focus) {
          yield* focus.spawn(gorilla, 'Gorilla beside the fatty');
          yield* focus.spawn(fatty, 'Fatty checkpoint guard');
          yield focus.waitForEnemies(fatty, 'Clear the fatty');
        });
      },
    },
    {
      at: 65.25,
      timePenaltySeconds: 40,
      *play(scene) {
        yield* scene.spawn(scalper, 'Final scalper');
        yield* scene.spawn(mafioso, 'Final rush', rushFromRight);
        yield scene.waitPast('final-granny');
        yield* scene.spawn(granny, 'Final granny', fromRight);
        yield scene.waitPast('slow-mafioso-wave');
        do {
          yield* scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
        } while (yield scene.repeatThrough('final-margin-mafioso'));

        yield* scene.spawn(mafioso, 'Final margin mafioso', marginFromRight);
        yield scene.waitPast('final-fatty');
        yield* scene.spawn(fatty, 'Final fatty');
      },
    },
  ],
});
