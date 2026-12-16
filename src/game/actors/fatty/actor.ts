import { moves } from './moves.js';
import { type ActionSelection, ActorSignal, Interruption, SpawnBehavior } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { CombatantActor } from '../combatant.js';

/** Owns its behavior methods and mutable action context. */
export class FattyActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.approach.bind(this), 'spawn:default');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection | undefined {
    switch (signal) {
      case ActorSignal.ThrowRelease:
        return this.select(this.retreat.bind(this), 'signal:ThrowRelease', {
          interruption: Interruption.ByHitsOnly,
        });
      default:
        return super.signalResponse(signal);
    }
  }

  protected *approach(): ActorSequence {
    this.face('linked');
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.bump(),
    });

    for (;;) {
      yield* this.walk();
    }
  }

  protected *bump(): ActorSequence {
    const move = moves.strike;

    yield this.presentFrame(move.charge);
    this.setInterruption(Interruption.ByHitsOnly);

    const bumps = this.countedPasses(move.bumps);

    do {
      yield this.presentFrame(move.bump);
      this.strike(move.hit);
    } while (bumps.another());

    this.setInterruption(Interruption.ByAnything);
    this.face('linked');
    this.face('reverse');
    yield* this.walk();
    yield* this.walk();
    yield this.refresh();
  }

  protected *walk(): ActorSequence {
    yield* this.presentFrames(moves.walk.stride);
  }

  protected *retreat(): ActorSequence {
    this.face('linked');
    this.face('reverse');
    yield* this.walk();
    this.setInterruption(Interruption.ByAnything);
    yield this.refresh();
  }
}
