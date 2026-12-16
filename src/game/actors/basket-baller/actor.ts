import { GameParameters } from '../../parameters.js';
import { fourFrameExit } from '../combat/locomotion.js';
import { moves } from './moves.js';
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

/** What decides this enemy's choices (see `GameParameters.enemies`). */
const choices = GameParameters.enemies.basketBaller;

/** Owns its behavior methods and mutable action context. */
export class BasketBallerActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.patrol.bind(this), 'spawn:default');
      default:
        return this.unknownStart(mode);
    }
  }

  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Linked:
        return undefined;
      default:
        return super.impactResponse(impact);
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

        if (!this.chance(choices.patrol.throwAtOncePercent)) {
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
    this.face('linked');
    this.face('reverse');
    yield* this.walk();
    yield* this.walk();
    yield this.refresh();
  }
}
