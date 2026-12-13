import { ANIMATION_CONTENT as basketBallerContent } from '../../data/actor-animations/basket-baller.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';

/** Owns its behavior methods and mutable action context. */
export class BasketBallerActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.basketBallerPatrol.bind(this), 'spawn:default');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Linked:
        return this.unsupportedResponse('impact:Linked', {
          allowsLinkedFollowup: true,
          facingOnRefresh: Facing.Left,
        });
      default:
        return super.impactResponse(impact);
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection {
    switch (signal) {
      case ActorSignal.ThrowRelease:
        return this.select(this.basketBallerRetreat.bind(this), 'signal:ThrowRelease', {
          allowsLinkedFollowup: false,
        });
      default:
        return super.signalResponse(signal);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.fourFrameExit.bind(this), 'timeout', {
      allowsLinkedFollowup: false,
      facingOnRefresh: Facing.Left,
    });
  }

  protected *basketBallerPatrol(): ActorSequence {
    cycle1: for (;;) {
      phase2: {
        if (this.compareEntityXWithWrapDependentLimit().below) {
          cycle3: for (;;) {
            this.face('linked');
            yield* this.basketBallerWalk();

            if (this.compareEntityXWithWrapDependentLimit().below) {
              continue cycle3;
            } else if (
              this.randomAtLeast(basketBallerContent.basketBallerPatrol.randomThresholds[0])
            ) {
              break phase2;
            } else {
              this.face('linked');
              yield* this.basketBallerWalk();
              yield* this.basketBallerWalk();
              break phase2;
            }
          }
        } else {
          break phase2;
        }
      }

      if (this.compareEntityXWithWrapDependentLimit().below) {
        continue cycle1;
      } else {
        this.face('linked');
        yield this.presentFrame(basketBallerContent.basketBallerPatrol.frames[0]);
        yield this.presentFrame(basketBallerContent.basketBallerPatrol.frames[1]);
        phase4: {
          if (!this.spawn(basketBallerContent.basketBallerPatrol.spawns[0])) {
            break phase4;
          } else {
            cycle5: for (;;) {
              yield this.presentFrame(basketBallerContent.basketBallerPatrol.frames[2]);

              if (this.repeat(basketBallerContent.basketBallerPatrol.repeatCounts[0])) {
                continue cycle5;
              } else {
                break phase4;
              }
            }
          }
        }

        this.face('reverse');
        yield* this.basketBallerWalk();
        yield this.refresh();

        return;
      }
    }
  }

  protected *basketBallerWalk(): ActorSequence {
    yield this.presentFrame(basketBallerContent.basketBallerWalk.frames[0]);
    yield this.presentFrame(basketBallerContent.basketBallerWalk.frames[1]);
    yield this.presentFrame(basketBallerContent.basketBallerWalk.frames[2]);
    yield this.presentFrame(basketBallerContent.basketBallerWalk.frames[3]);
  }

  protected *basketBallerRetreat(): ActorSequence {
    this.state.actionMode = ActionMode.ForcedOnly;
    this.face('linked');
    this.face('reverse');
    yield* this.basketBallerWalk();
    yield* this.basketBallerWalk();
    yield this.refresh();
  }
}
