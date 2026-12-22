import { punchCombo, twoHandedPunch } from '../units/player.js';
import { blackBelt } from '../units/enemies/black-belt.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { businessman } from '../units/enemies/businessman.js';
import { thug } from '../units/enemies/thug.js';
import { shorty } from '../units/enemies/shorty.js';
import {
  marginFromRight,
  panorama,
  patrolling,
  rushFromLeft,
  slowFromRight,
  street,
} from './engine/index.js';
import brownstones from '../../assets/graphics/panoramas/brownstones.png';
import crownShutters from '../../assets/graphics/panoramas/crown-shutters.png';
import projectionBooth from '../../assets/graphics/panoramas/projection-booth.png';
import loadingBay from '../../assets/graphics/panoramas/loading-bay.png';
import toRitz from '../../assets/graphics/panoramas/to-ritz.png';
import filmPosters from '../../assets/graphics/panoramas/film-posters.png';

/**
 * Bank Row, between the court and the Ritz. A stand-in: the scenery is borrowed from other streets
 * and the cast is the old one, until the bank and the businessman are drawn.
 */
export const bankRow = street({
  units: [thug, shorty, blackBelt, bruiser, businessman],
  timeLimitSeconds: 150,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: punchCombo, forward: twoHandedPunch },
  panorama: panorama(
    'bank-row',
    brownstones,
    crownShutters,
    projectionBooth,
    loadingBay,
    toRitz,
    filmPosters,
  ),
  marks: [
    { id: 'shorty-and-rush', percent: 37.5 },
    { id: 'black-belt-fight', percent: 55 },
    { id: 'bruiser', percent: 75 },
    { id: 'last-rush', percent: 92 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(businessman, 'Opening businessman');
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield* scene.arriveAt('shorty-and-rush');
        yield* scene.spawn(shorty, 'Shorty', patrolling);
        yield* scene.spawn(thug, 'Rush from behind', rushFromLeft);
        yield* scene.arriveAt('black-belt-fight');
        yield* scene.focus('Black Belt checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(blackBelt, 'Black Belt checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 27.79,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(businessman, 'Checkpoint businessman');
        yield scene.waitPast('bruiser');
        yield* scene.spawn(bruiser, 'Bruiser');
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('last-rush'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(shorty, 'Last shorty');
        yield* scene.spawn(businessman, 'Last businessman');
      },
    },
  ],
  // The street before this one has a third restart point. Entered there, the game plays this
  // street from its opening with that point's 40 seconds off the clock.
  unlistedRestartPoint: { timePenaltySeconds: 40 },
});
