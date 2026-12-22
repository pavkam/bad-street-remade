import { overheadThrow, spinKick, twoHandedPunch } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { cat } from '../units/enemies/cat.js';
import { catLady } from '../units/enemies/cat-lady.js';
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
import baitShop from '../../assets/graphics/panoramas/bait-shop.png';
import fishMarket from '../../assets/graphics/panoramas/fish-market.png';
import netLoft from '../../assets/graphics/panoramas/net-loft.png';
import tugboat from '../../assets/graphics/panoramas/tugboat.png';
import crabShack from '../../assets/graphics/panoramas/crab-shack.png';
import iceHouse from '../../assets/graphics/panoramas/ice-house.png';
import customsShed from '../../assets/graphics/panoramas/customs-shed.png';
import dockCrane from '../../assets/graphics/panoramas/dock-crane.png';
import ferryBooth from '../../assets/graphics/panoramas/ferry-booth.png';
import toCourt from '../../assets/graphics/panoramas/to-court.png';

/**
 * The docks at double length: the fourth street as the game plays it. A bait shop, a net loft, a
 * crab shack, a customs shed and a ferry booth stand along the quay between the classic's blocks.
 * The Cat lady chases her Cat past the fish market: neither is anybody to hit. The classic's cast,
 * blows, reach and its two guards, with twice the time. Each mark is named for the encounter it
 * releases.
 */
export const longFourthStreet = street({
  units: [thug, gorilla, granny, bulldog, blackBelt, shorty, bruiser, cat, catLady],
  timeLimitSeconds: 300,
  enemyReach: 64,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: overheadThrow, forward: twoHandedPunch, back: spinKick },
  panorama: panorama(
    'docks',
    anchorInn,
    baitShop,
    fishMarket,
    netLoft,
    tugboat,
    crabShack,
    iceHouse,
    customsShed,
    dockCrane,
    ferryBooth,
    toCourt,
  ),
  marks: [
    { id: 'granny-and-gorilla', percent: 11 },
    { id: 'gorilla-ambush', percent: 14 },
    { id: 'bulldog-ambush', percent: 17 },
    { id: 'cat-chase', percent: 20 },
    { id: 'second-granny-and-gorilla', percent: 24 },
    { id: 'last-gorilla-before-black-belt', percent: 27 },
    { id: 'first-guard', percent: 31 },
    { id: 'bulldog-and-granny', percent: 41 },
    { id: 'margin-thug', percent: 45 },
    { id: 'bulldog-and-slow-thug', percent: 54 },
    { id: 'second-guard', percent: 60 },
    { id: 'final-granny', percent: 70 },
    { id: 'quay-gorilla', percent: 77 },
    { id: 'slow-thug-wave', percent: 85 },
    { id: 'final-margin-thug', percent: 91 },
    { id: 'final-bruiser', percent: 96 },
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
        yield* scene.arriveAt('cat-chase');
        yield* scene.spawn(cat, 'Runaway cat');
        yield* scene.spawn(catLady, 'Cat lady', fromRight);
        yield* scene.arriveAt('second-granny-and-gorilla');
        yield* scene.spawn(granny, 'Second granny', fromRight);
        yield* scene.spawn(gorilla, 'Gorilla with second granny');
        yield* scene.arriveAt('last-gorilla-before-black-belt');
        yield* scene.spawn(gorilla, 'Last gorilla before the black belt');
        yield* scene.arriveAt('first-guard');
        yield* scene.focus('Black Belt checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(blackBelt, 'Black Belt checkpoint guard');

          yield focus.defeated(guard);
        });
        // Shorty arrives after scrolling resumes, and only then is the checkpoint earned.
        yield* scene.spawn(shorty, 'Checkpoint shorty', patrolling);
      },
    },
    {
      // Forty columns before the Black Belt's mark, where the camera stood for that fight.
      at: 22.29,
      timePenaltySeconds: 60,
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
        yield* scene.arriveAt('second-guard');
        yield* scene.focus('Gorilla beside the bruiser', function* (focus) {
          yield* focus.spawn(gorilla, 'Gorilla beside the bruiser');
          yield* focus.spawn(bruiser, 'Bruiser checkpoint guard');
          yield focus.waitForEnemies(bruiser, 'Clear the bruiser');
        });
      },
    },
    {
      // Forty columns before the Bruiser's mark.
      at: 51.3,
      timePenaltySeconds: 130,
      *play(scene) {
        yield* scene.spawn(shorty, 'Final shorty');
        yield* scene.spawn(thug, 'Final rush', rushFromRight);
        yield scene.waitPast('final-granny');
        yield* scene.spawn(granny, 'Final granny', fromRight);
        yield* scene.arriveAt('quay-gorilla');
        yield* scene.spawn(gorilla, 'Gorilla on the quay');
        yield* scene.spawn(bulldog, 'Bulldog on the quay');
        yield* scene.arriveAt('slow-thug-wave', bulldog);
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
