import { punchCombo, slap } from '../units/player.js';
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
import elStairs from '../../assets/graphics/panoramas/el-stairs.png';
import fireEscape from '../../assets/graphics/panoramas/fire-escape.png';
import gloveTruck from '../../assets/graphics/panoramas/glove-truck.png';
import sneakerWall from '../../assets/graphics/panoramas/sneaker-wall.png';

/**
 * Bank Row, between the court and the Ritz, and the first street of double length: three stretches,
 * two restart points and twice the time. Its scenery is still borrowed from other streets until the
 * bank is drawn.
 */
export const bankRow = street({
  units: [thug, shorty, blackBelt, bruiser, businessman],
  timeLimitSeconds: 300,
  enemyReach: 64,
  fastMomentum: true,
  // Street five has three restart points too: a life lost as it clears must not skip two stretches here.
  ignoresCarriedRestartPoint: true,
  attacks: { up: punchCombo, forward: slap },
  panorama: panorama(
    'bank-row',
    brownstones,
    crownShutters,
    elStairs,
    projectionBooth,
    fireEscape,
    loadingBay,
    gloveTruck,
    sneakerWall,
    toRitz,
    filmPosters,
  ),
  marks: [
    { id: 'thug-pair', percent: 16 },
    { id: 'shorty-and-rush', percent: 25 },
    { id: 'black-belt-fight', percent: 33 },
    { id: 'bruiser', percent: 44 },
    { id: 'conference-call', percent: 52 },
    { id: 'bruiser-fight', percent: 63 },
    { id: 'slow-thugs', percent: 74 },
    { id: 'last-rush', percent: 88 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(businessman, 'Opening businessman');
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield* scene.arriveAt('thug-pair');
        yield* scene.spawn(thug, 'Thug in front', slowFromRight);
        yield* scene.spawn(thug, 'Thug behind', rushFromLeft);
        yield* scene.arriveAt('shorty-and-rush');
        yield* scene.spawn(shorty, 'Shorty', patrolling);
        yield* scene.spawn(businessman, 'Businessman on the phone');
        yield* scene.arriveAt('black-belt-fight');
        yield* scene.focus('Black Belt checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(blackBelt, 'Black Belt checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the Black Belt's mark, where the camera stood for that fight.
      at: 19.01,
      timePenaltySeconds: 60,
      *play(scene) {
        yield* scene.spawn(businessman, 'Checkpoint businessman');
        yield scene.waitPast('bruiser');
        yield* scene.spawn(bruiser, 'Bruiser');
        yield* scene.arriveAt('conference-call');
        yield* scene.spawn(businessman, 'First on the call');
        yield* scene.spawn(businessman, 'Second on the call');
        yield* scene.arriveAt('bruiser-fight');
        yield* scene.focus('Bruiser checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(bruiser, 'Bruiser checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the Bruiser's mark.
      at: 48.94,
      timePenaltySeconds: 130,
      *play(scene) {
        yield* scene.spawn(shorty, 'Shorty after the Bruiser', patrolling);
        yield* scene.spawn(thug, 'Thug after the Bruiser', marginFromRight);
        yield scene.waitPast('slow-thugs');
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('last-rush'));

        scene.triggerEnemyTimeouts();
        yield* scene.spawn(shorty, 'Last shorty');
        yield* scene.spawn(businessman, 'Last businessman');
      },
    },
  ],
});
