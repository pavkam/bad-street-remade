import { ActorKind } from './kinds.js';
import { ActorSize } from './actor-size.js';
import { Interruption } from './slots.js';
import { SoundPriority } from './sound-priority.js';
import { fuseImpact, knockback } from '../sounds/index.js';
import { type ActionSelection, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence, Starts } from './actor.js';
import { EffectActor } from './effect.js';
import { enemy } from './enemy.js';
import { hit, InteractionId } from './interactions.js';
import { UNTOUCHABLE } from './shared/bodies.js';
import { step } from './shared/frames.js';
import { poseSheet } from './shared/pose-sheet.js';

const sheet = poseSheet(
  'motorcyclist',
  {
    RideForward: { hurt: { near: 70, far: 80, floor: 40, ceiling: 110 } },
    RideCrouched: { hurt: { near: 70, far: 80, floor: 40, ceiling: 110 } },
    ImpactRaised: { hurt: UNTOUCHABLE },
    ImpactRecoil: { hurt: UNTOUCHABLE },
    Hidden: {
      anchor: 96,
      hurt: UNTOUCHABLE,
      picture: null,
    },
  },
  { recoveryHidden: 'Hidden', recoveryRide: 'RideForward', recoveryCrouched: 'RideCrouched' },
  { common: { anchor: 96 } },
);
const { poses } = sheet;

const SCORE = 500;

/** Rides through the street; a light blow throws him off, and he is gone at the edge of the screen. */
class MotorcyclistActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.beginFixedRecovery(),
  };

  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Light:
        return this.select(this.impact.bind(this), 'impact:Light');
      default:
        return super.impactResponse(impact);
    }
  }

  /** He is flung away, slower with every frame. */
  protected *impact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.sound(knockback, SoundPriority.blow, 'the motorcyclist is flung away');
    this.leaveAtScreenEdge(() => this.finishMotorcyclistImpact());
    yield this.presentFrame(step(poses.ImpactRaised, { speed: 24 }));
    yield this.presentFrame(step(poses.ImpactRaised, { speed: 21 }));
    yield this.presentFrame(step(poses.ImpactRaised, { speed: 18 }));
    yield this.presentFrame(step(poses.ImpactRaised, { speed: 15 }));

    for (;;) {
      yield this.presentFrame(step(poses.ImpactRecoil, { speed: 12 }));
    }
  }

  protected *finishMotorcyclistImpact(): ActorSequence {
    this.loseStamina(10);
    this.sound(fuseImpact, SoundPriority.blast, 'the motorcycle crashes');
    yield this.presentFrame(step(poses.ImpactRecoil, { hold: 4, stop: true }));
    this.award(SCORE);
    yield this.remove();
  }
}

/** The motorcyclist rides in from the left edge and through the street. */
export const motorcyclist = enemy({
  name: ActorKind.Motorcyclist,
  size: ActorSize.BothPlaces,
  poses: sheet,
  enters: { left: { health: 10 } },
  hits: {
    [InteractionId.RidingMotorcyclist]: hit(Impact.Knockdown, { height: 32, near: 60, far: 116 }),
  },
  actor: () => MotorcyclistActor,
});
