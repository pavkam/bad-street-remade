import { standardExit } from '../combat/locomotion.js';
import { moves } from './moves.js';
import { ActionMode, type ActionSelection, Impact, SpawnBehavior } from '../action.js';
import { Facing } from '../../entities/motion-rules.js';
import type { ActorSequence } from '../actor.js';
import { CombatantActor } from '../combatant.js';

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
        return this.select(this.approach.bind(this), 'spawn:default');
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
    return this.select(() => standardExit(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *approach(): ActorSequence {
    for (;;) {
      this.disableLinkedCommandBypass();
      this.state.actionMode = ActionMode.ForcedOnly;
      this.face('linked');
      yield* this.walk();
      this.react('interruptible', () => this.isPlayerWithinProjectileRange(), {
        create: () => this.nearAttack(),
      });
    }
  }

  protected *nearAttack(): ActorSequence {
    const move = moves.nearAttack;

    yield this.presentFrame(move.windUp);
    yield* this.projectileAttack();
    this.face('reverse');

    do {
      yield* this.walk();
    } while (this.repeat(move.retreatWalks));

    yield this.refresh();
  }

  protected *boundaryApproach(): ActorSequence {
    const move = moves.boundaryApproach;

    this.disableLinkedCommandBypass();
    this.face('linked');
    this.state.actionMode = ActionMode.ForcedOnly;

    if (this.passesEntryLimit()) {
      yield* this.walk();
      yield this.refresh();

      return;
    }

    for (;;) {
      yield* this.jumpAttack();

      if (this.randomAtLeast(move.jumpAgainThreshold)) {
        continue;
      }

      this.react('interruptible', () => this.passesEntryLimit(), {
        create: () => this.boundaryTurn(),
      });

      while (!this.isPlayerWithinLeapRange()) {
        yield* this.walk();
      }

      yield* this.leap();

      yield* this.stalk(move);
    }
  }

  /** Once he has leapt at the player he stalks them until a reaction takes over. */
  private *stalk(move: typeof moves.boundaryApproach): ActorSequence {
    for (;;) {
      if (this.isPlayerWithinMarginalReach()) {
        yield this.presentFrame(move.beforeProjectile);
        yield* this.projectileAttack();
        this.face('reverse');
      }

      yield* this.walk();
    }
  }

  protected *boundaryTurn(): ActorSequence {
    this.face('linked');
    yield this.presentFrame(moves.boundaryTurn.turned);
    yield this.refresh();
  }

  protected *projectileAttack(): ActorSequence {
    const move = moves.projectileAttack;

    this.state.actionMode = ActionMode.ForcedOnly;
    this.face('linked');
    this.enableLinkedCommandBypass();
    yield this.presentFrame(move.windUp);

    while (this.spawn(move.attack)) {
      yield* this.presentFrames(move.throwSequence);

      if (!this.repeat(move.extraThrows)) {
        break;
      }
    }

    this.disableLinkedCommandBypass();
    yield this.presentFrame(move.recover);
  }

  protected *jumpAttack(): ActorSequence {
    const move = moves.jumpAttack;

    yield this.presentFrame(move.windUp);

    if (this.replaceAsset(move.leapVariant)) {
      this.state.actionMode = ActionMode.Locked;
      yield this.presentFrame(move.crouch);
      yield this.presentFrame(move.tuck);

      yield* this.presentFrames(move.ascent);

      this.spawn(move.shockwave);

      yield* this.presentFrames(move.descent);

      this.sound(move.landingCue);
      yield this.presentFrame(move.touchdown);
      this.shortenRendererResponse();
      this.replaceAsset(move.restoreVariant);
    }

    this.state.actionMode = ActionMode.Interruptible;
    yield this.presentFrame(move.recover);
  }

  protected *walk(): ActorSequence {
    yield* this.presentFrames(moves.walk.stride);
  }

  protected *leap(): ActorSequence {
    const move = moves.leap;

    yield this.presentFrame(move.windUp);
    this.state.actionMode = ActionMode.Locked;

    if (this.replaceAsset(move.leapVariant)) {
      yield this.presentFrame(move.crouch);
      yield this.presentFrame(move.tuck);

      yield* this.presentFrames([...move.ascent, ...move.descent]);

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
