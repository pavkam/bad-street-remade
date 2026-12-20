import { headbutt, punchCombo, spinKick } from '../units/player.js';
import { bulldog } from '../units/enemies/bulldog.js';
import { granny } from '../units/enemies/granny.js';
import { thug } from '../units/enemies/thug.js';
import {
  fromLeft,
  fromRight,
  panorama,
  patrolFromLeft,
  patrolFromRight,
  rushFromRight,
  slowFromRight,
  street,
} from './engine/index.js';
import pizzaShop from '../../assets/graphics/panoramas/pizza-shop.png';
import fireEscape from '../../assets/graphics/panoramas/fire-escape.png';
import clothesline from '../../assets/graphics/panoramas/clothesline.png';
import brownstones from '../../assets/graphics/panoramas/brownstones.png';
import toZoo from '../../assets/graphics/panoramas/to-zoo.png';

// The opening fills the camera view before the street begins to scroll.

export const firstStreet = street({
  units: [thug, granny, bulldog],
  timeLimitSeconds: 160,
  // The shortest reach of the ten streets: the first street's enemies engage from 54 units.
  enemyReach: 54,
  attacks: { up: punchCombo, forward: headbutt, back: spinKick },
  panorama: panorama('street-1', pizzaShop, fireEscape, clothesline, brownstones, toZoo),
  marks: [
    { id: 'reinforcements', percent: 43.1 },
    { id: 'granny-pair', percent: 51.72 },
    { id: 'patrol', percent: 60.34 },
    { id: 'checkpoint-fight', percent: 68.97 },
    { id: 'returning-patrol', percent: 77.59 },
    { id: 'final-wave', percent: 86.21 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'First opponent', fromRight);
        yield scene.waitPast('reinforcements');
        yield* scene.spawn(thug, 'Reinforcement', fromRight);
        yield* scene.arriveAt('granny-pair');
        yield* scene.spawn(thug, 'Thug with granny', fromRight);
        yield* scene.spawn(granny, 'Granny', fromRight);
        yield* scene.arriveAt('patrol');
        yield* scene.spawn(thug, 'Patrol', patrolFromRight);
        yield* scene.arriveAt('checkpoint-fight');
        yield* scene.focus('Checkpoint guard', function* (focus) {
          yield* focus.spawn(thug, 'Checkpoint guard', rushFromRight);
          yield focus.waitForEnemies(thug, 'Clear the checkpoint', fromRight);
        });
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.spawn(thug, 'First opponent after checkpoint', fromRight);
        yield scene.waitPast('returning-patrol');
        yield* scene.spawn(thug, 'Returning patrol', patrolFromLeft);
        yield* scene.arriveAt('final-wave');
        yield* scene.spawn(granny, 'Granny with bulldog', fromLeft);
        yield* scene.spawn(thug, 'Thug with bulldog', fromRight);
        yield* scene.spawn(bulldog, 'Bulldog');
        yield scene.waitForEnemies(bulldog, 'Clear the bulldog');
        yield* scene.spawn(thug, 'Last opponent', slowFromRight);
      },
    },
  ],
});
