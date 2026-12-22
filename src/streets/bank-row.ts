import { slap, spinKick, uppercut } from '../units/player.js';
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
import bankSteps from '../../assets/graphics/panoramas/bank-steps.png';
import tickerWindow from '../../assets/graphics/panoramas/ticker-window.png';
import revolvingDoor from '../../assets/graphics/panoramas/revolving-door.png';
import vaultVan from '../../assets/graphics/panoramas/vault-van.png';
import phoneBooths from '../../assets/graphics/panoramas/phone-booths.png';
import officeLobby from '../../assets/graphics/panoramas/office-lobby.png';
import shoeShine from '../../assets/graphics/panoramas/shoe-shine.png';
import glassTower from '../../assets/graphics/panoramas/glass-tower.png';
import toRitz from '../../assets/graphics/panoramas/to-ritz.png';
import filmPosters from '../../assets/graphics/panoramas/film-posters.png';

/**
 * Bank Row, between the court and the Ritz, and the first street of double length: three stretches,
 * two restart points and twice the time. The financial street at early evening: the bank's steps, a
 * broker's ticker, an armoured van, phone booths and a tower of glass.
 */
export const bankRow = street({
  units: [thug, shorty, blackBelt, bruiser, businessman],
  timeLimitSeconds: 300,
  enemyReach: 64,
  fastMomentum: true,
  // Three restart points of its own: none comes in from the street before or goes on to the next.
  keepsRestartPointsToItself: true,
  attacks: { up: uppercut, forward: slap, back: spinKick },
  panorama: panorama(
    'bank-row',
    bankSteps,
    tickerWindow,
    revolvingDoor,
    vaultVan,
    phoneBooths,
    officeLobby,
    shoeShine,
    glassTower,
    toRitz,
    filmPosters,
  ),
  marks: [
    { id: 'thug-pair', percent: 16 },
    { id: 'shorty-and-rush', percent: 25 },
    { id: 'black-belt-fight', percent: 33 },
    { id: 'armoured-van', percent: 44 },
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
        yield scene.waitPast('armoured-van');
        yield* scene.spawn(thug, 'Thug from behind the van', rushFromLeft);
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
