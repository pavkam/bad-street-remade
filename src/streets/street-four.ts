import { overheadThrow, spinKick, twoHandedPunch } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { gorilla } from '../units/enemies/gorilla.js';
import { granny } from '../units/enemies/granny.js';
import { blackBelt } from '../units/enemies/black-belt.js';
import { thug } from '../units/enemies/thug.js';
import { shorty } from '../units/enemies/shorty.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  panorama,
  patrolling,
  rushFromLeft,
  rushFromRight,
  slowFromRight,
  street,
} from './engine/index.js';
import anchorInn from '../../assets/graphics/panoramas/anchor-inn.png';
import fishMarket from '../../assets/graphics/panoramas/fish-market.png';
import tugboat from '../../assets/graphics/panoramas/tugboat.png';
import iceHouse from '../../assets/graphics/panoramas/ice-house.png';
import dockCrane from '../../assets/graphics/panoramas/dock-crane.png';
import toCourt from '../../assets/graphics/panoramas/to-court.png';

// Each mark is named for the encounter it releases. The opening, the second encounter
// and the final stretch each have their own run of marks.

export const fourthStreet = street({
  units: [thug, gorilla, granny, bulldog, blackBelt, shorty, bruiser],
  timeLimitSeconds: 150,
  enemyReach: 64,
  attacks: { up: overheadThrow, forward: twoHandedPunch, back: spinKick },
  panorama: panorama('street-4', anchorInn, fishMarket, tugboat, iceHouse, dockCrane, toCourt),
  marks: [
    { id: 'granny-and-gorilla', percent: 21.19 },
    { id: 'gorilla-ambush', percent: 25.42 },
    { id: 'bulldog-ambush', percent: 29.66 },
    { id: 'second-granny-and-gorilla', percent: 33.9 },
    { id: 'last-gorilla-before-black-belt', percent: 38.14 },
    { id: 'black-belt-fight', percent: 42.8 },
    { id: 'bulldog-and-granny', percent: 63.56 },
    { id: 'margin-thug', percent: 67.8 },
    { id: 'bulldog-and-slow-thug', percent: 78.39 },
    { id: 'bruiser-fight', percent: 82.2 },
    { id: 'final-granny', percent: 88.98 },
    { id: 'slow-thug-wave', percent: 93.22 },
    { id: 'final-margin-thug', percent: 95.34 },
    { id: 'final-bruiser', percent: 97.46 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'Opening rush', rushFromLeft);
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
        yield* scene.arriveAt('last-gorilla-before-black-belt');
        yield* scene.spawn(gorilla, 'Last gorilla before the black belt');
        yield* scene.arriveAt('black-belt-fight');
        yield* scene.focus('Black Belt checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(blackBelt, 'Black Belt checkpoint guard');

          yield focus.defeated(guard);
        });
        // Shorty arrives after scrolling resumes, and only then is the checkpoint earned.
        yield* scene.spawn(shorty, 'Checkpoint shorty', patrolling);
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
        yield* scene.arriveAt('margin-thug');
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        do {
          yield* scene.spawn(thug, 'Thug wave', rushFromRight);
        } while (yield scene.repeatThrough('bulldog-and-slow-thug'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(bulldog, 'Bulldog with slow thug');
        yield* scene.spawn(thug, 'Slow thug', slowFromRight);
        yield* scene.arriveAt('bruiser-fight');
        yield* scene.focus('Gorilla beside the bruiser', function* (focus) {
          yield* focus.spawn(gorilla, 'Gorilla beside the bruiser');
          yield* focus.spawn(bruiser, 'Bruiser checkpoint guard');
          yield focus.waitForEnemies(bruiser, 'Clear the bruiser');
        });
      },
    },
    {
      at: 65.25,
      timePenaltySeconds: 40,
      *play(scene) {
        yield* scene.spawn(shorty, 'Final shorty');
        yield* scene.spawn(thug, 'Final rush', rushFromRight);
        yield scene.waitPast('final-granny');
        yield* scene.spawn(granny, 'Final granny', fromRight);
        yield scene.waitPast('slow-thug-wave');
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('final-margin-thug'));

        yield* scene.spawn(thug, 'Final margin thug', marginFromRight);
        yield scene.waitPast('final-bruiser');
        yield* scene.spawn(bruiser, 'Final bruiser');
      },
    },
  ],
});
