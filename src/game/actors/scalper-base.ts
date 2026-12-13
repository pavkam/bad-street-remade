import { ANIMATION_CONTENT as scalperContent } from '../../data/actor-animations/scalper.js';
import { requiredAt } from '../encoding.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { GameActor } from './game-actor.js';
import { ACTOR_RULES } from './rule-values.js';

/** Shared behavior for this actor family. */
export abstract class ScalperBaseActor extends GameActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.scalperPatrol.bind(this), 'spawn:default');
      case SpawnBehavior.Patrol:
        return this.select(this.scalperPatrol.bind(this), 'spawn:Patrol', {
          allowsLinkedFollowup: false,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Knockdown:
        return this.select(this.scalperPatrol.bind(this), 'impact:Knockdown', {
          allowsLinkedFollowup: false,
          facingOnRefresh: Facing.Left,
        });
      default:
        return super.impactResponse(impact);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.scalperPatrol.bind(this), 'timeout', {
      allowsLinkedFollowup: false,
      facingOnRefresh: Facing.Left,
    });
  }

  protected watchForPlayer(): void {
    this.react('always', () => this.advanceLinkForNearPlayerOutsideCenterBand().accepted, {
      name: 'scalper-player-encounter',
      create: () => this.scalperPlayerEncounter(),
    });
  }

  protected *pauseAndPatrol(): ActorSequence {
    for (;;) {
      yield this.presentFrame(scalperContent.scalperPatrol.frames[0]);
      yield this.presentFrame(scalperContent.scalperPatrol.frames[1]);

      do {
        yield* this.scalperWalk();
      } while (this.repeat(scalperContent.scalperPatrol.repeatCounts[0]));
    }
  }

  protected *scalperPatrol(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.clearLinkAndConditionallyPlaceEntityOnRight();
    this.face('linked');
    this.watchForPlayer();

    do {
      yield* this.scalperWalk();
    } while (this.repeat(scalperContent.scalperPatrol.repeatCounts[0]));

    yield* this.pauseAndPatrol();
  }

  protected *leaveScene(): ActorSequence {
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'scalper-exit',
      create: () => this.scalperExit(),
    });

    for (;;) {
      this.face('linked');
      this.face('reverse');
      yield* this.scalperRun();
    }
  }

  protected *scalperPlayerEncounter(): ActorSequence {
    if (!this.hasTimeoutEvent()) {
      if (!this.compareLinkSlotWithOneThenClearIt().below) {
        do {
          this.face('linked');
          this.face('reverse');
          yield* this.scalperRun();
        } while (this.repeat(scalperContent.scalperPlayerEncounter.repeatCounts[0]));

        this.watchForPlayer();
        this.face('linked');
        yield* this.pauseAndPatrol();

        return;
      }

      yield this.presentFrame(scalperContent.scalperPlayerEncounter.frames[0]);

      // Preserve both attempts and the allocation gate: it makes the bomb/life drops exclusive.
      if (
        !this.randomAtLeast(scalperContent.scalperPlayerEncounter.randomThresholds[0]) &&
        !this.spawn(scalperContent.scalperPlayerEncounter.spawns[0])
      ) {
        yield this.presentFrame(scalperContent.scalperPlayerEncounter.frames[1]);
        yield* this.leaveScene();

        return;
      }

      this.spawn(scalperContent.scalperPlayerEncounter.spawns[1]);
      yield this.presentFrame(scalperContent.scalperPlayerEncounter.frames[2]);
    }

    yield* this.leaveScene();
  }

  protected *scalperExit(): ActorSequence {
    yield this.remove();
  }

  protected *scalperWalk(): ActorSequence {
    yield this.presentFrame(scalperContent.scalperWalk.frames[0]);
    yield this.presentFrame(scalperContent.scalperWalk.frames[1]);
    yield this.presentFrame(scalperContent.scalperWalk.frames[2]);
  }

  protected *scalperRun(): ActorSequence {
    yield this.presentFrame(scalperContent.scalperRun.frames[0]);
    yield this.presentFrame(scalperContent.scalperRun.frames[1]);
    yield this.presentFrame(scalperContent.scalperRun.frames[2]);
  }

  compareLinkSlotWithOneThenClearIt(): {
    below: boolean;
    linkedToOne: boolean;
  } {
    const previous = this.state.linkedSlot;

    this.state.linkedSlot = 0;

    return { below: previous < 1, linkedToOne: previous === 1 };
  }

  hasTimeoutEvent(): boolean {
    return this.state.timeoutTrigger !== 0;
  }

  advanceLinkForNearPlayerOutsideCenterBand(): {
    advanced: boolean;
    accepted: boolean;
  } {
    if (this.hasTimeoutEvent()) {
      return { advanced: false, accepted: true };
    }

    const actor = this.state;

    const x = actor.projectedX;

    if (x >= ACTOR_RULES.centerBandStart && x < ACTOR_RULES.centerBandEnd) {
      return { advanced: false, accepted: true };
    }

    const near = this.horizontalPlayerDistance() < ACTOR_RULES.closePlayerDistance;

    if (near) {
      actor.linkedSlot = (actor.linkedSlot + 1) & ACTOR_RULES.byteMask;
    }

    return { advanced: near, accepted: near };
  }

  clearLinkAndConditionallyPlaceEntityOnRight(): boolean {
    this.state.linkedSlot = 0;
    const leftOfCenter =
      requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).projectedX <
      ACTOR_RULES.centerSideThreshold;

    if (!leftOfCenter) {
      this.state.x = ACTOR_RULES.rightEntryPosition;
    }

    return leftOfCenter;
  }
}
