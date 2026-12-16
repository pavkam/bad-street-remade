import { fourFrameExit } from '../combat/locomotion.js';
import { moves } from './moves.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { CombatantActor } from '../combatant.js';
import { Interruption } from '../../playfield/slots.js';

/** What decides this enemy's choices; odds are percent: `chance(45)` is true in 45 rolls of a hundred. */
export const choices = {
  patrol: {
    /** He throws at once; otherwise he dribbles two more strides before the throw. */
    throwAtOncePercent: 90,
  },
} as const;

/** Owns its behavior methods and mutable action context. */
export class BasketBallerActor extends CombatantActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.patrol(),
  };

  /** Not held by a linked strike. */
  protected override readonly unanswered = [Impact.Linked];

  override signalResponse(signal: ActorSignal): ActionSelection | undefined {
    switch (signal) {
      case ActorSignal.ThrowRelease:
        return this.select(this.retreat.bind(this), 'signal:ThrowRelease');
      default:
        return super.signalResponse(signal);
    }
  }

  protected override *whenTimedOut(): ActorSequence {
    yield* fourFrameExit(this);
  }

  protected *patrol(): ActorSequence {
    const move = moves.patrol;

    for (;;) {
      if (this.isBeyondEntryLimit()) {
        do {
          this.face('partner');
          yield* this.walk();
        } while (this.isBeyondEntryLimit());

        if (!this.chance(choices.patrol.throwAtOncePercent)) {
          this.face('partner');
          yield* this.walk();
          yield* this.walk();
        }
      }

      if (this.isBeyondEntryLimit()) {
        continue;
      }

      this.face('partner');
      yield this.presentFrame(move.windUp);
      yield this.presentFrame(move.raiseBall);

      if (this.launch(move.ball)) {
        const throwUpdates = this.countedPasses(move.throwUpdates);

        do {
          yield this.presentFrame(move.throwBall);
        } while (throwUpdates.another());
      }

      this.face('reverse');
      yield* this.walk();
      yield this.refresh();

      return;
    }
  }

  protected *walk(): ActorSequence {
    yield* this.presentFrames(moves.walk.dribble);
  }

  protected *retreat(): ActorSequence {
    this.setInterruption(Interruption.ByHitsOnly);
    this.face('partner');
    this.face('reverse');
    yield* this.walk();
    yield* this.walk();
    yield this.refresh();
  }
}
