import type { ActionSelection } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { UnitSize } from '../unit-size.js';
import { Interruption } from '../state.js';
import { fuseImpact } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import { baseUnit, type UnitFactory } from '../unit.js';
import { unit } from '../declaration.js';
import { ENTER_AT_OWNER } from '../entry.js';
import { UnitKind } from '../kinds.js';
import { hop, motionOptions, step } from '../shared/frames.js';
import { poseSheet } from '../shared/pose-sheet.js';
import type { UnitSequence } from '../unit-script.js';

const sheet = poseSheet('bomb', {
  FuseFirst: {
    anchor: 24,
    hurt: { near: 14, far: 28, floor: 28, ceiling: 78 },
    bottomInset: 20,
    height: 22,
  },
  FuseSecond: {
    anchor: 24,
    hurt: { near: 10, far: 24, floor: 28, ceiling: 78 },
    bottomInset: 20,
    height: 22,
  },
  Explosion: {
    anchor: 24,
    hurt: { near: 10, far: 24, floor: 28, ceiling: 78 },
    bottomInset: 22,
    height: 22,
  },
});

const { poses } = sheet;

/** The fuse sputters this many times before the blast. */
const SPUTTERS = 27;
/** The points for a bomb that the player grabs and throws away. */
const GRAB_SCORE = 500;

/** A bounce climbs by these heights, one per frame, hangs two frames and drops back the same way. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- heights, one per frame
const BOUNCE = hop([16, 9, 4, 2, 1], 111).map((shift, index) =>
  step(index % 2 === 0 ? poses.FuseFirst : poses.FuseSecond, {
    shift,
    ...motionOptions(index === 0 ? { speed: 9 } : 'preserve'),
  }),
);

/**
 * The scalper's bomb. It fuses and explodes where it lands, and when the player's grab reaches it
 * while it fuses it bounces away for points. Nothing lowers its health,
 * so it has no death or timeout of its own, and a bomb never receives a signal (it only sends one).
 */
const bombUnit: UnitFactory = (game, state) => {
  const base = baseUnit(game, state);
  const originalAnswerToImpact = base.answerToImpact;
  const actor = Object.assign(base, {
    /** A bomb is only ever launched to fuse (the scalper's `SpawnBehavior.Bomb`), so it has one start. */
    initialBehavior(): ActionSelection {
      return actor.select(() => actor.bombFuse(), 'spawn:Bomb');
    },

    answerToImpact(impact: Impact): ActionSelection | undefined {
      switch (impact) {
        case Impact.Knockback:
          return actor.select(() => actor.bonusBounce(), 'impact:Knockback');
        default:
          return originalAnswerToImpact(impact);
      }
    },

    *bombFuse(): UnitSequence {
      actor.setInterruption(Interruption.ByAnything);
      actor.state.doubledLines = false;
      actor.leaveAtScreenEdge();
      yield actor.presentFrame(step(poses.FuseFirst, { shift: -21 }));

      const sputters = actor.countedPasses(SPUTTERS);

      do {
        yield actor.presentFrame(step(poses.FuseFirst, { stop: true }));
        yield actor.presentFrame(step(poses.FuseSecond));
      } while (sputters.another());

      actor.setPlayerAttackerHeading();
      actor.game.camera.requestShake();
      actor.sound(fuseImpact, SoundPriority.blast, 'the bomb goes off');
      actor.broadcast(UnitSignal.Blast);

      yield actor.presentFrame(step(poses.FuseFirst));
      yield actor.presentFrame(step(poses.Explosion, { shift: -5 }));
      yield actor.presentFrame(step(poses.FuseFirst, { shift: 5 }));
      yield actor.presentFrame(step(poses.Explosion, { milliseconds: 111, shift: -5 }));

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
      // The bomb takes the player's heading without turning; a `face` mode for it would add a step to the
      // yield traces the replays pin, so this stays the one write of the heading outside the base.
      // eslint-disable-next-line no-restricted-syntax
      actor.state.direction = actor.game.units.player.direction;
    },
  });

  return actor;
};

/** The bomb the scalper drops. */
export const bomb = unit({
  name: UnitKind.Bomb,
  attributes: { size: UnitSize.Prop },
  poses: sheet,
  enters: { start: { entry: ENTER_AT_OWNER } },
  unit: () => bombUnit,
});
