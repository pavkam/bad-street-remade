import { type ActionSelection, responses } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { UnitSize } from '../unit-size.js';
import { Interruption } from '../state.js';
import { fuseImpact } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import { baseUnit } from '../unit.js';
import { companion } from '../declaration.js';
import { hop, step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';

/** The fuse sputters this many times before the blast. */
const SPUTTERS = 27;

/** The points for a bomb that the player grabs and throws away. */
const GRAB_SCORE = 500;

/** The bomb Shorty drops. */
export const bomb = companion({
  name: 'bomb',
  attributes: { size: UnitSize.Prop },
  // The sphere is drawn tall because the bomb shows at half height; 28 rows of inset keep its foot
  // where it stood when the picture was shorter.
  poses: {
    BombFuseLong: {
      frames: ['bomb-fuse-long-flare'],
      picture: 'shorty/bomb-fuse-long',
      anchor: 24,
      hurt: { near: 14, far: 28, floor: 28, ceiling: 78 },
      bottomInset: 28,
      height: 22,
    },
    BombFuseShort: {
      frames: ['bomb-fuse-short-flare'],
      picture: 'shorty/bomb-fuse-short',
      anchor: 24,
      hurt: { near: 10, far: 24, floor: 28, ceiling: 78 },
      bottomInset: 28,
      height: 22,
    },
    BombExplosion: {
      frames: ['bomb-explosion-sparks'],
      picture: 'shorty/bomb-explosion',
      anchor: 24,
      hurt: { near: 10, far: 24, floor: 28, ceiling: 78 },
      bottomInset: 22,
      height: 22,
    },
  },
  /**
   * Shorty's bomb. It fuses and explodes where it lands, and when the player's grab reaches it
   * while it fuses it bounces away for points. Nothing lowers its health,
   * so it has no death or timeout of its own, and a bomb never receives a signal (it only sends one).
   */
  unit: ({ poses }) => {
    /** A bounce climbs by these heights, one per frame, hangs two frames and drops back the same way. */
    // eslint-disable-next-line @typescript-eslint/no-magic-numbers -- heights, one per frame
    const BOUNCE = hop([16, 9, 4, 2, 1], 111).map((shift, index) =>
      step(index % 2 === 0 ? poses.BombFuseLong : poses.BombFuseShort, {
        shift,
        ...(index === 0 && { unitsPerSecond: 162 }),
      }),
    );

    return (game, state) => {
      const base = baseUnit(game, state);
      const actor = Object.assign(base, {
        /** A bomb is only ever launched to fuse (Shorty's `SpawnBehavior.Bomb`), so it has one start. */
        initialBehavior(): ActionSelection {
          return actor.select(() => actor.bombFuse(), 'spawn:Bomb');
        },

        answerToImpact: responses(base.answerToImpact, {
          [Impact.Knockback]: (): ActionSelection =>
            actor.select(() => actor.bonusBounce(), 'impact:Knockback'),
        }),

        *bombFuse(): UnitSequence {
          actor.setInterruption(Interruption.ByAnything);
          actor.state.doubledLines = false;
          actor.leaveAtScreenEdge();
          yield actor.presentFrame(step(poses.BombFuseLong, { shift: -21 }));

          const sputters = actor.countedPasses(SPUTTERS);

          do {
            yield actor.presentFrame(step(poses.BombFuseLong, { stop: true }));
            yield actor.presentFrame(step(poses.BombFuseShort));
          } while (sputters.another());

          actor.setPlayerAttackerHeading();
          actor.game.camera.requestShake();
          actor.sound(fuseImpact, SoundPriority.blast, 'the bomb goes off');
          actor.broadcast(UnitSignal.Blast);

          yield actor.presentFrame(step(poses.BombFuseLong));
          yield actor.presentFrame(step(poses.BombExplosion, { shift: -5 }));
          yield actor.presentFrame(step(poses.BombFuseLong, { shift: 5 }));
          yield actor.presentFrame(step(poses.BombExplosion, { milliseconds: 111, shift: -5 }));

          yield actor.remove();
        },

        *bonusBounce(): UnitSequence {
          actor.setInterruption(Interruption.ByNothing);
          actor.copyPlayerMotionDirection();
          actor.award(GRAB_SCORE);
          actor.leaveAtScreenEdge();

          for (;;) {
            yield* actor.presentFrames(BOUNCE);
          }
        },

        copyPlayerMotionDirection(): void {
          // Copy the player's heading without turning the drawing or adding another script step.
          // eslint-disable-next-line no-restricted-syntax
          actor.state.direction = actor.game.play.player.direction;
        },
      });

      return actor;
    };
  },
});
