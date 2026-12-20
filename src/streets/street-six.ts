import { headbutt, punchCombo } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { granny } from '../units/enemies/granny.js';
import { blackBelt } from '../units/enemies/black-belt.js';
import { thug } from '../units/enemies/thug.js';
import {
  fromLeft,
  fromRight,
  marginFromRight,
  panorama,
  repeatedFromRight,
  rushFromLeft,
  slowFromRight,
  street,
} from './engine/index.js';
import cinema from '../../assets/graphics/panoramas/cinema.png';
import moonAlley from '../../assets/graphics/panoramas/moon-alley.png';
import projectionBooth from '../../assets/graphics/panoramas/projection-booth.png';
import toScrap from '../../assets/graphics/panoramas/to-scrap.png';

export const sixthStreet = street({
  units: [thug, granny, bulldog, blackBelt],
  timeLimitSeconds: 120,
  enemyReach: 64,
  fastMomentum: true,
  attacks: { up: punchCombo, forward: headbutt },
  panorama: panorama('street-6', cinema, moonAlley, projectionBooth, toScrap),
  marks: [
    { id: 'granny-and-slow-thugs', percent: 47.41 },
    { id: 'repeated-thug', percent: 68.97 },
    { id: 'margin-thug-wave', percent: 77.59 },
    { id: 'black-belt-wave', percent: 98.28 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'Margin thug', marginFromRight);
        yield* scene.spawn(thug, 'Rushing thug', rushFromLeft);
        yield* scene.arriveAt('granny-and-slow-thugs');
        yield* scene.spawn(granny, 'Granny', fromLeft);
        do {
          yield* scene.spawn(thug, 'Slow thug wave', slowFromRight);
        } while (yield scene.repeatThrough('repeated-thug'));

        yield* scene.spawn(thug, 'Repeated thug', repeatedFromRight);
        // This street has no fight that pauses scrolling; the checkpoint simply follows the wave.
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(bulldog, 'Checkpoint bulldog');
        yield* scene.spawn(granny, 'Checkpoint granny', fromRight);
        yield scene.waitPast('margin-thug-wave');
        do {
          yield* scene.spawn(thug, 'Margin thug wave', marginFromRight);
        } while (yield scene.repeatThrough('black-belt-wave'));

        yield* scene.spawn(blackBelt, 'Black Belt');
        // Thugs keep arriving for as long as the black belt is alive.
        do {
          yield* scene.spawn(thug, 'Thug beside the black belt', repeatedFromRight);
        } while (yield scene.repeatWhileEnemiesRemain(blackBelt, 'Black Belt reinforcements'));

        scene.triggerEnemyTimeouts();
      },
    },
  ],
  // Streets 5 and 10 come before this one and have a third restart point. Entered there, the
  // game plays this street from its opening with that point's 40 seconds off the clock.
  unlistedRestartPoint: { timePenaltySeconds: 40 },
});
