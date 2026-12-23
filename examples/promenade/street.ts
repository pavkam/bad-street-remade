// A street written from docs/authoring-streets.md alone, to see whether the guide is enough: five
// blocks of the pizza street, a restart point, a minute on the clock and no enemy, so a player who only walks
// right reaches the end gate. Where it stands in the order is the caller's.
import { headbutt, punchCombo, spinKick } from 'badstr/units/player.js';
import type { DeclaredUnit } from 'badstr/units/declaration.js';
import { panorama, street, type Street } from 'badstr/streets/engine/index.js';
import pizzaShop from '../../assets/graphics/panoramas/pizza-shop.png';
import fireEscape from '../../assets/graphics/panoramas/fire-escape.png';
import clothesline from '../../assets/graphics/panoramas/clothesline.png';
import brownstones from '../../assets/graphics/panoramas/brownstones.png';
import toZoo from '../../assets/graphics/panoramas/to-zoo.png';

/** An optional enemy enters at the start of the promenade. */
export function promenadeStreet(enemy?: DeclaredUnit): Street {
  return street({
    units: enemy ? [enemy] : [],
    timeLimitSeconds: 60,
    enemyReach: 60,
    attacks: { up: punchCombo, forward: headbutt, back: spinKick },
    panorama: panorama('promenade', pizzaShop, fireEscape, clothesline, brownstones, toZoo),
    marks: [{ id: 'halfway', percent: 50 }],
    checkpoints: [
      {
        *play(scene) {
          if (enemy) {
            yield* scene.spawn(enemy, 'Stomper', { from: 'right' });
          }

          yield* scene.arriveAt('halfway');
        },
      },
      {
        at: 34.48,
        timePenaltySeconds: 30,
        *play() {
          // Nothing to do: the street ends when the camera is at the gate.
        },
      },
    ],
  });
}
