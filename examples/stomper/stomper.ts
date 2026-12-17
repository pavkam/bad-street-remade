// An enemy written from docs/authoring-enemies.md alone: the Stomper walks at the player and stamps
// when close. Its pictures, its two moves, its one hit and its one sound are its own.
import type { ActorSequence } from 'badstr/actors/actor.js';
import { CombatantActor } from 'badstr/actors/combatant.js';
import { enemy } from 'badstr/actors/enemy.js';
import { Impact } from 'badstr/actors/action.js';
import { step } from 'badstr/actors/shared/frames.js';
import { SoundPriority } from 'badstr/actors/sound-priority.js';
import { Track } from 'badstr/audio/index.js';

/** How close the player must come (world units) for the stomper to stomp. */
const STOMP_REACH = 60;

/** The stamp: two low notes. */
export const thud = new Track([
  function* (composer) {
    yield composer.C2(3);
    yield composer.G1(9);
  },
]);

export const stomper = enemy({
  name: 'stomper',
  // The pictures are stomper/stand, walk, stomp, hurt and down; a pose states only what its picture cannot tell.
  poses: { Stand: {}, Walk: {}, Stomp: {}, Hurt: {}, Down: {} },
  fighter: { stand: 'Stand', hurt: 'Hurt', fallen: 'Down' },
  enters: { right: { health: 2, timeoutFrames: 480 } },
  hits: { stomp: { impact: Impact.Low, height: 40, near: 10, far: 60, damage: 1 } },

  actor: ({ poses, hits }) => {
    const stride = [
      step(poses.Stand, { hold: 3, ground: true, speed: 3 }),
      step(poses.Walk, { hold: 3 }),
    ];

    return class StomperActor extends CombatantActor {
      *begin(): ActorSequence {
        this.face('partner');
        this.react('interruptible', () => this.horizontalPlayerDistance() < STOMP_REACH, {
          create: () => this.stomp(),
        });

        for (;;) {
          yield* this.presentFrames(stride);
        }
      }

      *stomp(): ActorSequence {
        yield this.presentFrame(step(poses.Stand, { hold: 6, stop: true }));
        // With the priority of a jump: it does not cut across one, nor one across it.
        this.sound(thud, SoundPriority.jump, 'the stomper stamps');
        this.strike(hits.stomp);
        yield this.presentFrame(step(poses.Stomp, { hold: 8 }));
        yield this.refresh();
      }
    };
  },
});
