// An enemy written from docs/authoring-enemies.md alone: the Stomper walks at the player and stamps
// when close. Its pictures, its two moves, its one hit and its one sound are its own.
import type { ActorSequence } from 'badstr/units/actor.js';
import { Fighter } from 'badstr/units/enemies/fighter.js';
import { enemy } from 'badstr/units/declaration.js';
import { Impact } from 'badstr/combat/impact.js';
import { step } from 'badstr/units/shared/frames.js';
import type { GameSound } from 'badstr/sounds/game-sound.js';
import { jump } from 'badstr/sounds/jump.js';
import { notes } from 'badstr/sounds/notation.js';

/** How close the player must come (world units) for the stomper to stomp. */
const STOMP_REACH = 60;

/** The stamp, as strong as a jump: it does not interrupt one and is not interrupted by one. */
export const thud: GameSound = {
  name: 'stomper-thud',
  strength: jump.strength,
  voices: [() => notes('C2/3 G1/9')],
};

export const stomper = enemy({
  name: 'stomper',
  // The pictures are stomper/stand, walk, stomp, hurt and down; a pose states only what its picture cannot tell.
  poses: { Stand: {}, Walk: {}, Stomp: {}, Hurt: {}, Down: {} },
  fighter: { stand: 'Stand', hurt: 'Hurt', fallen: 'Down' },
  attributes: { health: 2, timeoutFrames: 480 },
  enters: { right: {} },
  hits: { stomp: { impact: Impact.Combination, height: 40, near: 10, far: 60, damage: 1 } },

  actor: ({ poses, hits }) => {
    const stride = [
      step(poses.Stand, { hold: 3, ground: true, speed: 3 }),
      step(poses.Walk, { hold: 3 }),
    ];

    return class StomperActor extends Fighter {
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
        this.sound(thud);
        this.strike(hits.stomp);
        yield this.presentFrame(step(poses.Stomp, { hold: 8 }));
        yield this.refresh();
      }
    };
  },
});
