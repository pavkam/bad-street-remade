// A street of its own, written from docs/authoring-streets.md: the brick rowhouses' picture and
// restart points, a ninety-second limit, and the Lurker (lurker.ts) as its cast. Where it stands in
// the order is the caller's: a test puts it eleventh, the page first.
import { mafioso } from 'badstr/game/actors/mafioso/mafioso.js';
import type { Enemy } from 'badstr/game/actors/enemy.js';
import { arriveAt, fromRight, rushFromRight, street, type Street } from 'badstr/street.js';

const first = 20;
const second = 45;
const restartFight = 60;
const last = 85;

/** The street for a Lurker family (the pictures it needs are decoded by the caller). */
export function lurkerStreet(enemy: Enemy, id: number, nextId: number): Street {
  const lurker = enemy.cast;

  return street({
    id,
    nextId,
    timeLimitSeconds: 90,
    enemyReach: 60,
    strikes: { family: 'combination', sweep: true },
    panorama: 'brick-rowhouses',
    checkpoints: [
      {
        *play(scene) {
          yield scene.spawn(lurker, 'Lone lurker', fromRight);
          yield* arriveAt(scene, first);
          yield scene.spawn(lurker, 'First lurker', fromRight);
          yield scene.spawn(mafioso.cast, 'Escort', rushFromRight);
          yield* arriveAt(scene, second);
          yield scene.spawn(lurker, 'Second pair lurker', fromRight);
          yield* arriveAt(scene, restartFight);
          scene.pauseScrolling();
          yield scene.spawn(lurker, 'Guard lurker', fromRight);
          yield scene.waitForEnemies(lurker, 'Guard gone');
          scene.resumeAtNextCheckpoint();
        },
      },
      {
        at: 41.89,
        timePenaltySeconds: 30,
        *play(scene) {
          yield scene.spawn(lurker, 'Late lurker', fromRight);
          yield scene.spawn(mafioso.cast, 'Late mafioso', rushFromRight);
          yield* arriveAt(scene, last);
          yield scene.spawn(lurker, 'Last lurker', fromRight);
        },
      },
    ],
  });
}
