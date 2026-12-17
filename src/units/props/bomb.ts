import type { ActionSelection } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { UnitSize } from '../unit-size.js';
import { Interruption } from '../state.js';
import { fuseImpact } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import { Unit } from '../unit.js';
import { unit } from '../declaration.js';
import { ENTER_AT_OWNER } from '../../streets/entry.js';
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
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the original's heights, one per frame
const BOUNCE = hop([16, 9, 4, 2, 1], 2).map((shift, index) =>
  step(index % 2 === 0 ? poses.FuseFirst : poses.FuseSecond, {
    shift,
    ...motionOptions(index === 0 ? { speed: 9 } : 'preserve'),
  }),
);

/**
 * The scalper's bomb. It fuses and explodes where it lands, and when the player's grab reaches it
 * while it fuses it bounces away for points. Nothing lowers its health (docs/evidence/removed-actor-routines.md),
 * so it has no death or timeout of its own, and a bomb never receives a signal (it only sends one).
 */
class Bomb extends Unit {
  /** A bomb is only ever launched to fuse (the scalper's `SpawnBehavior.Bomb`), so it has one start. */
  override initialBehavior(): ActionSelection {
    return this.select(this.bombFuse.bind(this), 'spawn:Bomb');
  }

  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Knockback:
        return this.select(this.bonusBounce.bind(this), 'impact:Knockback');
      default:
        return super.impactResponse(impact);
    }
  }

  protected *bombFuse(): UnitSequence {
    this.setInterruption(Interruption.ByAnything);
    this.state.doubledLines = false;
    this.leaveAtScreenEdge();
    yield this.presentFrame(step(poses.FuseFirst, { shift: -21 }));

    const sputters = this.countedPasses(SPUTTERS);

    do {
      yield this.presentFrame(step(poses.FuseFirst, { stop: true }));
      yield this.presentFrame(step(poses.FuseSecond));
    } while (sputters.another());

    this.setPlayerAttackerHeading();
    this.game.response.requestShake();
    this.sound(fuseImpact, SoundPriority.blast, 'the bomb goes off');
    this.broadcast(UnitSignal.Blast);

    yield this.presentFrame(step(poses.FuseFirst));
    yield this.presentFrame(step(poses.Explosion, { shift: -5 }));
    yield this.presentFrame(step(poses.FuseFirst, { shift: 5 }));
    yield this.presentFrame(step(poses.Explosion, { hold: 2, shift: -5 }));

    yield this.remove();
  }

  protected *bonusBounce(): UnitSequence {
    this.setInterruption(Interruption.ByNothing);
    this.copyPlayerMotionDirection();
    this.award(GRAB_SCORE);
    this.leaveAtScreenEdge();

    for (;;) {
      yield* this.presentFrames(BOUNCE);
    }
  }

  private copyPlayerMotionDirection(): void {
    // The bomb takes the player's heading without turning; a `face` mode for it would add a step to the
    // yield traces the replays pin, so this stays the one write of the heading outside the base.
    // eslint-disable-next-line no-restricted-syntax
    this.state.direction = this.game.slots.player.direction;
  }
}

/** The bomb the scalper drops. */
export const bomb = unit({
  name: UnitKind.Bomb,
  attributes: { size: UnitSize.Prop },
  poses: sheet,
  enters: { start: { entry: ENTER_AT_OWNER } },
  unit: () => Bomb,
});
