import { hasShortActionBank } from '../entities/artwork-rules.js';
import {
  type ActionIdentity,
  ActionMode,
  type ActionPolicy,
  type ActionSelection,
  type ActorBehavior,
  type ActorSignal,
  canRecoverFromLinkedAttack,
  type Impact,
  isLinkedAttackInProgress,
  isLinkedAttackOver,
  LinkedState,
  type RequestPolicy,
  sameIdentity,
  SpawnBehavior,
} from './action.js';
import { Facing } from '../entities/motion-rules.js';
import { refreshAction } from './action-cycle.js';
import { restoreTransformedAsset } from './combat/transform.js';
import { ControlButton } from '../input/control-button.js';
import type { ControlSource } from '../input/controls.js';
import { Script } from '../scripting.js';
import type { ActorSequence, ActorServices, ActorUpdate } from './actor.js';
import { ActorWorld, RANDOM_RANGE } from './actor-world.js';

export type { ActorFacing, ActorInteraction, LinkedSpawn } from './actor-world.js';

export type BehaviorFactory = () => ActorSequence;
export type { ActorBehavior } from './action.js';
type ReactionPhase = 'always' | 'interruptible';

interface ActorReaction {
  readonly test: () => boolean;
  respond: ActorBehavior;
}

class BehaviorScript extends Script {
  constructor(private readonly create: BehaviorFactory) {
    super();
  }

  protected override execute(): ActorSequence {
    return this.create();
  }
}
interface SuspendedAction {
  readonly sequence: Script;
  readonly frames: number;
  readonly lastFrame: ActorWorld['lastFrame'];
}

/** Action ownership: reactions select methods, and suspended generators retain local progress. */

import { COMBAT_MOVES } from './shared/combat-moves.js';

export abstract class GameActor extends ActorWorld {
  private readonly reactions: Record<ReactionPhase, ActorReaction | null> = {
    always: null,
    interruptible: null,
  };

  private behaviorValue: ActorBehavior | null = null;
  private replacement: ActorBehavior | null = null;
  private suspended: SuspendedAction | ActorBehavior | null = null;
  private repetition: { remaining: number } | null = null;

  abstract initialBehavior(mode: SpawnBehavior): ActionSelection;
  impactResponse(impact: Impact): ActionSelection {
    return this.unsupportedResponse(`impact:${String(impact)}`);
  }

  signalResponse(signal: ActorSignal): ActionSelection {
    return this.unsupportedResponse(`signal:${String(signal)}`);
  }

  /** The action an actor takes when its stamina is gone. */
  deathResponse(): ActionSelection {
    return this.unsupportedResponse('death');
  }

  /** The action an actor takes when the stage's timer runs out on it. */
  timeoutResponse(): ActionSelection {
    return this.unsupportedResponse('timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  get defaultSelection(): ActionSelection {
    const selection = this.control.defaultSelection;

    if (!selection) {
      throw new Error('Actor has no default behavior');
    }

    return selection;
  }

  dispose(): void {
    this.stop();

    if (this.suspended && 'sequence' in this.suspended) {
      this.suspended.sequence.cancel();
    }

    this.suspended = null;
    this.reactions.always = null;
    this.reactions.interruptible = null;
  }

  get rewardThreshold(): number {
    return this.game.entities.rewardThreshold;
  }

  protected override createAnimation(): Script {
    if (!this.behaviorValue) {
      throw new Error('Actor has no behavior');
    }

    return new BehaviorScript(this.behaviorValue.create);
  }

  beginBehavior(behavior: ActorBehavior): void {
    this.repetition = null;
    this.reactions.always = null;
    this.replaceBehavior(behavior);
  }

  private replaceBehavior(behavior: ActorBehavior): void {
    if (
      this.suspended &&
      'sequence' in this.suspended &&
      this.sequence === this.suspended.sequence
    ) {
      this.sequence = undefined;
    }

    this.behaviorValue = behavior;
    this.start();
  }

  beforeFrame(services: ActorServices): void {
    this.servicesValue = services;
    this.replacement = null;
    const always = this.reactions.always;

    if (always?.test()) {
      this.replacement = always.respond;
      this.reactions.always = null;
    }

    const interruptible = this.reactions.interruptible;

    if (this.state.actionMode < ActionMode.Locked && interruptible?.test()) {
      this.replacement = interruptible.respond;
      this.reactions.interruptible = null;
    }

    if (this.replacement) {
      this.replaceBehavior(this.replacement);
    }
  }

  protected override transition(kind: 'refresh' | 'resume', services: ActorServices): ActorUpdate {
    if (kind === 'refresh') {
      const result = refreshAction(this, services);

      return { kind: 'actor', removed: result.removed };
    }

    const suspended = this.suspended;

    if (!suspended) {
      throw new Error('Actor has no suspended action');
    }

    this.suspended = null;
    this.control.lastSelection = this.control.resumeSelection;

    if ('sequence' in suspended) {
      this.stop();
      this.sequence = suspended.sequence;
      this.framesPresented = suspended.frames;
      this.lastFrame = suspended.lastFrame;
    } else {
      this.replaceBehavior(suspended);
    }

    return this.advance(services);
  }

  react(phase: ReactionPhase, test: () => boolean, respond: ActorBehavior): void {
    this.reactions[phase] = { test, respond };
  }

  stopReaction(phase: ReactionPhase): void {
    this.reactions[phase] = null;
  }

  saveCurrentAction(): boolean {
    if (this.replacement) {
      this.suspended = this.replacement;
    } else if (this.sequence) {
      this.suspended = {
        sequence: this.sequence,
        frames: this.framesPresented,
        lastFrame: this.lastFrame,
      };
    }

    return true;
  }

  saveFixedAction(create: BehaviorFactory): void {
    this.suspended = { create };
  }

  saveWhenFacingChanges(): boolean {
    if (this.state.facing === this.game.entities.facingSnapshot) {
      return false;
    }

    this.saveCurrentAction();
    this.snapshotFacing();

    return true;
  }

  snapshotFacing(): boolean {
    this.snapshotFacingAndSuppressBoundaryMode();

    return true;
  }

  linkedRecoveryReady(): boolean {
    const linked = this.state.linked.linkedState;
    const ready = linked === LinkedState.Idle || linked === LinkedState.Active;
    const reaction = this.reactions.always;

    if (ready && reaction) {
      reaction.respond = {
        create: () => this.refreshSelection(),
      };
    }

    return canRecoverFromLinkedAttack(linked);
  }

  private *refreshSelection(): ActorSequence {
    yield this.refresh();
  }

  linkedRecoveryIdle(): boolean {
    const linked = this.state.linked.linkedState;
    const reaction = this.reactions.always;

    if (linked === LinkedState.Idle && reaction) {
      reaction.respond = {
        create: () => restoreTransformedAsset(this),
      };
    }

    return isLinkedAttackOver(linked);
  }

  get streetId(): number {
    return this.game.session.active.streetId;
  }

  select(
    behavior: BehaviorFactory,
    identity: string | ActionIdentity,
    policy: ActionPolicy = {},
  ): ActionSelection {
    return {
      ...policy,
      allowsLinkedFollowup: policy.allowsLinkedFollowup ?? true,
      identity: typeof identity === 'string' ? { kind: 'intent', name: identity } : identity,
      behavior: {
        create: behavior,
        acceptsRequest: policy.acceptsRequest ?? true,
      },
    };
  }

  protected unsupportedResponse(
    identity: string | ActionIdentity,
    policy: ActionPolicy = {},
  ): ActionSelection {
    return this.select(this.restoreAssetAndRefresh.bind(this), identity, {
      ...policy,
      acceptsRequest: false,
    });
  }

  initializeBehavior(mode: SpawnBehavior): void {
    this.setDefaultSelection(this.initialBehavior(mode));
    // Fixed recovery resumes with the neutral selection until an interruption replaces it.
    this.control.resumeSelection = this.initialBehavior(SpawnBehavior.Default);
  }

  setDefaultSelection(selection: ActionSelection): void {
    this.control.defaultSelection = selection;
    this.control.lastSelection = selection;
    this.control.desiredSelection = selection;
    this.control.pending = null;
    this.control.immediate = false;
    this.control.death = 'none';
    this.beginBehavior(selection.behavior);
  }

  readSelection(_controls: ControlSource): ActionSelection {
    return this.control.desiredSelection ?? this.defaultSelection;
  }

  requestSignal(signal: ActorSignal, policy: Exclude<RequestPolicy, 'none'> = 'interrupt'): void {
    this.control.pending = { selection: this.signalResponse(signal), policy };
  }

  requestImpact(impact: Impact): void {
    this.control.pending = { selection: this.impactResponse(impact), policy: 'forced' };
  }

  repeat(count: number): boolean {
    if (!this.repetition) {
      this.repetition = { remaining: count };

      return true;
    }

    if (this.repetition.remaining > 0) {
      this.repetition.remaining--;

      return true;
    }

    this.repetition = null;

    return false;
  }

  repeatWhileHeld(count: number): boolean {
    this.repetition ??= { remaining: count };

    if (this.commandUnchanged() && this.repetition.remaining > 0) {
      this.repetition.remaining--;

      return true;
    }

    this.repetition = null;

    return false;
  }

  commandUnchanged(): boolean {
    return sameIdentity(
      this.readSelection(this.services.controls).identity,
      this.control.lastSelection?.identity,
    );
  }

  attackHeld(): boolean {
    const identity = this.readSelection(this.services.controls).identity;

    return identity.kind === 'input' && Boolean(identity.buttons & ControlButton.Attack);
  }

  linkedActionActive(): boolean {
    return isLinkedAttackInProgress(this.state.linked.linkedState);
  }

  randomAtLeast(threshold: number): boolean {
    return this.game.randomInteger(RANDOM_RANGE) >= threshold;
  }

  /**
   * Draws the prop with single lines (the impact effect) and reports whether the actor's artwork has the short action
   * bank. The original also assigned the effect's draw action to the sprite channels; the
   * 320 x 200 indexed picture no longer reads those choices, so only the bank reaches gameplay.
   */
  assignCurrentAssetEffect(): boolean {
    this.game.renderer.drawPropWithSingleLines();

    return hasShortActionBank(this.state.artwork);
  }

  /** Whether the player faces right (the original also reassigned the actor's draw action). */
  assignCurrentAssetAction(): boolean {
    return this.playerFacesRight();
  }

  /** Lands, gives back the borrowed artwork and refreshes: the recovery of an actor that cannot be hit this way. */
  *restoreAssetAndRefresh(): ActorSequence {
    const move = COMBAT_MOVES.restoreAssetAndRefresh;

    yield this.presentFrame(move.landing);
    this.replaceAsset(move.restoreVariant);
    yield this.refresh();
  }
}
