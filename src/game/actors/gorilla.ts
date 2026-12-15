import { GORILLA_MOVES } from '../../data/actor-animations/gorilla.js';
import { ActionMode, type ActionSelection, Impact, SpawnBehavior } from './action.js';
import { Facing } from '../entities/motion-rules.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';

/** The renderer's response count after the gorilla's throw. */
const SHORT_RENDERER_RESPONSE = 5;
/** Pixels within which the player is close enough for the projectile attack. */
const PROJECTILE_RANGE = 33;
/** Pixels within which the player is close enough to leap at. */
const LEAP_RANGE = 45;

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
      this.react('interruptible', () => this.isPlayerWithinProjectileRange(), {
        name: 'gorillaNearAttack',
        create: () => this.gorillaNearAttack(),
      });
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

    if (this.passesEntryLimit()) {
      yield* this.gorillaWalk();
      yield this.refresh();

      return;
    }

    for (;;) {
      yield* this.gorillaJumpAttack();

      if (this.randomAtLeast(move.jumpAgainThreshold)) {
        continue;
      }

      this.react('interruptible', () => this.passesEntryLimit(), {
        name: 'boundaryTurn',
        create: () => this.boundaryTurn(),
      });

      while (!this.isPlayerWithinLeapRange()) {
        yield* this.gorillaWalk();
      }

      yield* this.gorillaLeap();

      // Once he has leapt at the player he stalks them until a reaction takes over.
      for (;;) {
        if (this.isPlayerWithinMarginalReach()) {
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
      this.shortenRendererResponse();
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
      this.shortenRendererResponse();
      this.replaceAsset(move.restoreVariant);
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  enableLinkedCommandBypass(): void {
    this.game.entities.linkedCommandBypass = true;
  }

  disableLinkedCommandBypass(): void {
    this.game.entities.linkedCommandBypass = false;
  }

  shortenRendererResponse(): void {
    this.game.renderer.rendererResponseCount = SHORT_RENDERER_RESPONSE;
  }

  /** Whether the player is within 33 pixels, close enough for the projectile attack. */
  isPlayerWithinProjectileRange(): boolean {
    return this.horizontalPlayerDistance() < PROJECTILE_RANGE;
  }

  /** Whether the player is within 45 pixels, close enough to leap at. */
  isPlayerWithinLeapRange(): boolean {
    return this.horizontalPlayerDistance() < LEAP_RANGE;
  }
}
