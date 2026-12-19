// A street written from docs/authoring-streets.md alone, to see whether the guide is enough: the grey
// stoops' picture and restart points, a minute on the clock and no enemy, so a player who only walks
// right reaches the end gate. Where it stands in the order is the caller's.
import { combinationStrike, forwardStrike, sweep } from 'badstr/units/player.js';
import type { DeclaredUnit } from 'badstr/units/declaration.js';
import greyStoops from '../../assets/graphics/panoramas/street-1.png';
import { street, type Street } from 'badstr/streets/engine/index.js';

/** An optional enemy enters at the start of the promenade. */
export function promenadeStreet(enemy?: DeclaredUnit): Street {
  return street({
    units: enemy ? [enemy] : [],
    timeLimitSeconds: 60,
    enemyReach: 60,
    attacks: { up: combinationStrike, forward: forwardStrike, back: sweep },
    panorama: greyStoops,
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
