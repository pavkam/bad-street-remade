import { GORILLA_MOVES } from '../../data/actor-animations/gorilla.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';
import { ACTOR_RULES } from './rule-values.js';

/** Owns its behavior methods and mutable action context. */
export class GorillaActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.gorillaApproach.bind(this), 'spawn:default');
      case SpawnBehavior.Patrol:
        return this.select(this.boundaryApproach.bind(this), 'spawn:Patrol');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Lift:
        return this.unsupportedResponse('impact:Lift', {
          facingOnRefresh: Facing.Left,
        });
      default:
        return super.impactResponse(impact);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.mafiosoExit.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *gorillaApproach(): ActorSequence {
    for (;;) {
      this.disableLinkedCommandBypass();
      this.state.actionMode = ActionMode.ForcedOnly;
      this.face('linked');
      yield* this.gorillaWalk();
      this.react(
        'interruptible',
        () => this.comparePlayerHorizontalDistanceWithThirtyThree().near,
        { name: 'gorillaNearAttack', create: () => this.gorillaNearAttack() },
      );
    }
  }

  protected *gorillaNearAttack(): ActorSequence {
    const move = GORILLA_MOVES.gorillaNearAttack;

    yield this.presentFrame(move.windUp);
    yield* this.gorillaProjectileAttack();
    this.face('reverse');

    do {
      yield* this.gorillaWalk();
    } while (this.repeat(move.retreatWalks));

    yield this.refresh();
  }

  protected *boundaryApproach(): ActorSequence {
    const move = GORILLA_MOVES.boundaryApproach;

    this.disableLinkedCommandBypass();
    this.face('linked');
    this.state.actionMode = ActionMode.ForcedOnly;

    if (this.compareEntityXWithWrapDependentLimit().below) {
      yield* this.gorillaWalk();
      yield this.refresh();

      return;
    }

    for (;;) {
      yield* this.gorillaJumpAttack();

      if (this.randomAtLeast(move.jumpAgainThreshold)) {
        continue;
      }

      this.react('interruptible', () => this.compareEntityXWithWrapDependentLimit().below, {
        name: 'boundaryTurn',
        create: () => this.boundaryTurn(),
      });

      while (!this.comparePlayerHorizontalDistanceWithFortyFive().near) {
        yield* this.gorillaWalk();
      }

      yield* this.gorillaLeap();

      // Once he has leapt at the player he stalks them until a reaction takes over.
      for (;;) {
        if (this.comparePlayerHorizontalDistanceWithStageMargin().near) {
          yield this.presentFrame(move.beforeProjectile);
          yield* this.gorillaProjectileAttack();
          this.face('reverse');
        }

        yield* this.gorillaWalk();
      }
    }
  }

  protected *boundaryTurn(): ActorSequence {
    this.face('linked');
    yield this.presentFrame(GORILLA_MOVES.boundaryTurn.turned);
    yield this.refresh();
  }

  protected *gorillaProjectileAttack(): ActorSequence {
    const move = GORILLA_MOVES.gorillaProjectileAttack;

    this.state.actionMode = ActionMode.ForcedOnly;
    this.face('linked');
    this.enableLinkedCommandBypass();
    yield this.presentFrame(move.windUp);

    while (this.spawn(move.attack)) {
      for (const frame of move.throwSequence) {
        yield this.presentFrame(frame);
      }

      if (!this.repeat(move.extraThrows)) {
        break;
      }
    }

    this.disableLinkedCommandBypass();
    yield this.presentFrame(move.recover);
  }

  protected *gorillaJumpAttack(): ActorSequence {
    const move = GORILLA_MOVES.gorillaJumpAttack;

    yield this.presentFrame(move.windUp);

    if (this.replaceAsset(move.leapVariant)) {
      this.state.actionMode = ActionMode.Locked;
      yield this.presentFrame(move.crouch);
      yield this.presentFrame(move.tuck);

      for (const frame of move.ascent) {
        yield this.presentFrame(frame);
      }

      this.spawn(move.shockwave);

      for (const frame of move.descent) {
        yield this.presentFrame(frame);
      }

      this.sound(move.landingCue);
      yield this.presentFrame(move.touchdown);
      this.setRendererResponseToFive();
      this.replaceAsset(move.restoreVariant);
    }

    this.state.actionMode = ActionMode.Interruptible;
    yield this.presentFrame(move.recover);
  }

  protected *gorillaWalk(): ActorSequence {
    for (const frame of GORILLA_MOVES.gorillaWalk.stride) {
      yield this.presentFrame(frame);
    }
  }

  protected *gorillaLeap(): ActorSequence {
    const move = GORILLA_MOVES.gorillaLeap;

    yield this.presentFrame(move.windUp);
    this.state.actionMode = ActionMode.Locked;

    if (this.replaceAsset(move.leapVariant)) {
      yield this.presentFrame(move.crouch);
      yield this.presentFrame(move.tuck);

      for (const frame of [...move.ascent, ...move.descent]) {
        yield this.presentFrame(frame);
      }

      this.sound(move.landingCue);
      yield this.presentFrame(move.touchdown);
      this.setRendererResponseToFive();
      this.replaceAsset(move.restoreVariant);
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  enableLinkedCommandBypass(): void {
    this.game.entities.linkedCommandBypass = 1;
  }

  disableLinkedCommandBypass(): void {
    this.game.entities.linkedCommandBypass = 0;
  }

  setRendererResponseToFive(): void {
    this.game.renderer.rendererResponseCount = ACTOR_RULES.shortRenderResponse;
  }

  comparePlayerHorizontalDistanceWithFortyFive(): {
    distance: number;
    near: boolean;
    equal: boolean;
  } {
    const distance = this.horizontalPlayerDistance();

    return {
      distance,
      near: distance < ACTOR_RULES.nearPlayerDistance,
      equal: distance === ACTOR_RULES.nearPlayerDistance,
    };
  }

  comparePlayerHorizontalDistanceWithThirtyThree(): {
    distance: number;
    near: boolean;
    equal: boolean;
  } {
    const distance = this.horizontalPlayerDistance();

    return {
      distance,
      near: distance < ACTOR_RULES.mediumPlayerDistance,
      equal: distance === ACTOR_RULES.mediumPlayerDistance,
    };
  }
}
