import { fourFrameExit } from '../combat/locomotion.js';
import { moves } from './moves.js';
import { tuning } from './tuning.js';
import {
  type ActionSelection,
  ActorSignal,
  Impact,
  Interruption,
  SpawnBehavior,
} from '../action.js';
import { Facing } from '../../entities/motion-rules.js';
import type { ActorSequence } from '../actor.js';
import { CombatantActor } from '../combatant.js';

/** Owns its behavior methods and mutable action context. */
export class BasketBallerActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.patrol.bind(this), 'spawn:default');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Linked:
        return this.unsupportedResponse('impact:Linked', {
          facingOnRefresh: Facing.Left,
        });
      default:
        return super.impactResponse(impact);
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection {
    switch (signal) {
      case ActorSignal.ThrowRelease:
        return this.select(this.retreat.bind(this), 'signal:ThrowRelease', {
          interruption: Interruption.ByHitsOnly,
        });
      default:
        return super.signalResponse(signal);
    }
  }

  override timeoutResponse(): ActionSelection {
    return this.select(() => fourFrameExit(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *patrol(): ActorSequence {
    const move = moves.patrol;

    for (;;) {
      if (this.passesEntryLimit()) {
        do {
          this.face('linked');
          yield* this.walk();
        } while (this.passesEntryLimit());

        if (!this.chance(tuning.patrol.throwAtOncePercent)) {
          this.face('linked');
          yield* this.walk();
          yield* this.walk();
        }
      }

      if (this.passesEntryLimit()) {
        continue;
      }

      this.face('linked');
      yield this.presentFrame(move.windUp);
      yield this.presentFrame(move.raiseBall);

      if (this.launch(move.ball)) {
        do {
          yield this.presentFrame(move.throwBall);
        } while (this.sharedCountLeft(move.throwUpdates));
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
    this.face('linked');
    this.face('reverse');
    yield* this.walk();
    yield* this.walk();
    yield this.refresh();
  }
}
