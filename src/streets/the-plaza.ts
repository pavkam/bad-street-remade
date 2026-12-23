import { dustKick, jumpKick, spinKick } from '../units/player.js';
import { biker } from '../units/enemies/biker.js';
import { blackBelt } from '../units/enemies/black-belt.js';
import { bruiser } from '../units/enemies/bruiser.js';
import { dribbler } from '../units/enemies/dribbler.js';
import { pimp } from '../units/enemies/pimp.js';
import { streetGirl } from '../units/enemies/street-girl.js';
import { businessman } from '../units/enemies/businessman.js';
import { thug } from '../units/enemies/thug.js';
import {
  fromLeft,
  marginFromRight,
  panorama,
  patrolling,
  repeatedFromRight,
  rushFromRight,
  street,
} from './engine/index.js';
import plazaArch from '../../assets/graphics/panoramas/plaza-arch.png';
import grandHotel from '../../assets/graphics/panoramas/grand-hotel.png';
import fountain from '../../assets/graphics/panoramas/fountain.png';
import cityHall from '../../assets/graphics/panoramas/city-hall.png';
import paradeStand from '../../assets/graphics/panoramas/parade-stand.png';
import statueRow from '../../assets/graphics/panoramas/statue-row.png';
import championsPodium from '../../assets/graphics/panoramas/champions-podium.png';

/**
 * The Plaza, after the gym: the last street of the route. The city's square at night, dressed for a
 * celebration: an arch, a grand hotel, a fountain, city hall, a grandstand, statues and a winner's podium.
 */
export const thePlaza = street({
  units: [thug, blackBelt, bruiser, biker, dribbler, businessman, pimp, streetGirl],
  timeLimitSeconds: 320,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: jumpKick, forward: dustKick, back: spinKick, upForward: jumpKick },
  panorama: panorama(
    'the-plaza',
    plazaArch,
    grandHotel,
    fountain,
    cityHall,
    paradeStand,
    statueRow,
    championsPodium,
  ),
  marks: [
    { id: 'black-belt', percent: 16 },
    { id: 'dribbler', percent: 25 },
    { id: 'bruiser-fight', percent: 33 },
    { id: 'biker-wave', percent: 43 },
    { id: 'bikers-gone', percent: 53 },
    { id: 'black-belt-fight', percent: 63 },
    { id: 'second-biker-wave', percent: 73 },
    { id: 'last-fight', percent: 89 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'Opening rush', rushFromRight);
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield* scene.arriveAt('black-belt');
        yield* scene.spawn(blackBelt, 'Patrolling black belt', patrolling);
        yield* scene.spawn(businessman, 'Businessman leaving the hotel');
        yield* scene.arriveAt('dribbler');
        yield* scene.spawn(dribbler, 'Dribbler');
        yield* scene.spawn(thug, 'Thug with the dribbler', marginFromRight);
        yield* scene.arriveAt('bruiser-fight');
        yield* scene.focus('Bruiser checkpoint guard', function* (focus) {
          const guard = yield* focus.spawn(bruiser, 'Bruiser checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the Bruiser's mark, where the camera stood for that fight.
      at: 19.67,
      timePenaltySeconds: 60,
      *play(scene) {
        yield* scene.spawn(thug, 'Checkpoint thug', repeatedFromRight);
        yield* scene.spawn(pimp, 'Pimp on the hotel steps');
        yield scene.waitPast('biker-wave');
        do {
          yield* scene.spawn(biker, 'Biker wave');
        } while (yield scene.repeatThrough('bikers-gone'));

        yield* scene.arriveAt('black-belt-fight');
        yield* scene.focus('Black Belt checkpoint guard', function* (focus) {
          // A rider takes up the whole street: nobody else gets in until he is gone.
          yield focus.waitForEnemies(biker, 'Let the last rider leave');
          const guard = yield* focus.spawn(blackBelt, 'Black Belt checkpoint guard');

          yield focus.defeated(guard);
        });
      },
    },
    {
      // Forty columns before the Black Belt's mark.
      at: 49.67,
      timePenaltySeconds: 130,
      *play(scene) {
        yield* scene.spawn(dribbler, 'Dribbler after the Black Belt');
        yield* scene.spawn(streetGirl, 'Girl after the Black Belt', fromLeft);
        yield scene.waitPast('second-biker-wave');
        do {
          yield* scene.spawn(biker, 'Second biker wave');
        } while (yield scene.repeatThrough('last-fight'));

        scene.triggerEnemyTimeouts();
        yield scene.waitForEnemies(biker, 'Let the last rider of the wave leave');
        yield* scene.spawn(bruiser, 'Last bruiser');
        yield* scene.spawn(businessman, 'Last businessman');
      },
    },
  ],
});
