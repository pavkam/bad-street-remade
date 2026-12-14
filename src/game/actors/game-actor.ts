import { hasShortActionBank } from '../../data/artwork-rules.js';
import { isNegativeByte, requiredAt } from '../encoding.js';
import { ActionMode, ControlButton, Facing, MotionPhase } from '../game-rules.js';
import type { ControlSource } from '../input/controls.js';
import { Script } from '../scripting.js';
import type { ActorBehavior } from './action.js';
import {
  type ActionIdentity,
  type ActionPolicy,
  type ActionSelection,
  type ActorSignal,
  type Impact,
  type RequestPolicy,
  sameIdentity,
  SpawnBehavior,
} from './action.js';
import type { ActorSequence, ActorServices, ActorUpdate } from './actor.js';
import { ActorWorld, LinkedState, RULES } from './actor-world.js';

export type { ActorFacing, ActorInteraction, LinkedSpawn } from './actor-world.js';

export type BehaviorFactory = () => ActorSequence;
export type { ActorBehavior } from './action.js';
export type ReactionPhase = 'always' | 'interruptible';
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
  readonly name: string | null;
  readonly frames: number;
  readonly lastFrame: ActorWorld['lastFrame'];
}

/** Native action ownership: reactions select methods, and suspended generators retain local progress. */

import { COMBAT_MOVES } from '../../data/actor-animations/combat.js';
import { ACTOR_RULES, ActorDirection } from './rule-values.js';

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

  protected deathResponse(): ActionSelection {
    return this.unsupportedResponse('death');
  }

  protected timeoutResponse(): ActionSelection {
    return this.unsupportedResponse('timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected get defaultSelection(): ActionSelection {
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
    this.start(behavior.name);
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
      const result = this.refreshAction(services);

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
      this.animationValue = suspended.name;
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
        name: this.animation,
        frames: this.framesPresented,
        lastFrame: this.lastFrame,
      };
    }

    return true;
  }

  saveFixedAction(create: BehaviorFactory): void {
    this.suspended = { name: 'fallingRecovery', create };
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
    const linked = requiredAt(this.game.entities.items, this.state.linkedSlot).linkedState;
    const ready = linked === LinkedState.Idle || linked === LinkedState.Active;
    const reaction = this.reactions.always;

    if (ready && reaction) {
      reaction.respond = {
        name: 'refreshInput',
        create: () => this.refreshSelection(),
      };
    }

    return ready || linked < LinkedState.Active;
  }

  private *refreshSelection(): ActorSequence {
    yield this.refresh();
  }

  linkedRecoveryIdle(): boolean {
    const linked = requiredAt(this.game.entities.items, this.state.linkedSlot).linkedState;
    const reaction = this.reactions.always;

    if (linked === LinkedState.Idle && reaction) {
      reaction.respond = {
        name: 'restoreTransformedAsset',
        create: () => this.restoreTransformed(),
      };
    }

    return linked <= 0 || linked === LinkedState.Idle;
  }

  protected restoreTransformed(): ActorSequence {
    return this.restoreTransformedAsset();
  }

  get stageVariant(): number {
    return this.game.session.active.variant;
  }

  select(
    routine: BehaviorFactory,
    identity: string | ActionIdentity,
    policy: ActionPolicy = {},
  ): ActionSelection {
    return {
      ...policy,
      allowsLinkedFollowup: policy.allowsLinkedFollowup ?? true,
      identity: typeof identity === 'string' ? { kind: 'intent', name: identity } : identity,
      behavior: {
        name: routine.name
          .replace(/^bound /, '')
          .replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
        create: routine,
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

  protected readSelection(_controls: ControlSource): ActionSelection {
    return this.control.desiredSelection ?? this.defaultSelection;
  }

  requestSignal(signal: ActorSignal, policy: Exclude<RequestPolicy, 'none'> = 'interrupt'): void {
    this.control.pending = { selection: this.signalResponse(signal), policy };
  }

  requestImpact(impact: Impact): void {
    this.control.pending = { selection: this.impactResponse(impact), policy: 'forced' };
  }

  prepareAction(): void {
    this.state.actionLockTicks = Math.max(0, this.state.actionLockTicks - 1);
    const request = this.control.pending;

    this.control.requestPolicy = request?.policy ?? 'none';
    const mode = this.state.actionMode;

    if (
      request &&
      ((request.policy === 'interrupt' && mode === ActionMode.Interruptible) ||
        (request.policy === 'forced' && mode < ActionMode.Locked))
    ) {
      if (request.selection.behavior.acceptsRequest) {
        this.control.desiredSelection = request.selection;
        this.control.immediate = true;
        this.state.frameDuration = 0;
      }

      return;
    }

    this.control.pending = null;
    this.control.desiredSelection = this.defaultSelection;
    this.control.immediate = false;
  }

  private requestLifecycleAction(): void {
    if (this.state.health === 0 || isNegativeByte(this.state.health)) {
      if (this.control.death === 'immediate' || this.control.death === 'guarded') {
        return;
      }

      const immediate = this.state.actionMode < ActionMode.Locked;

      this.control.desiredSelection = this.deathResponse();
      this.control.immediate = immediate;
      this.control.death = immediate ? 'immediate' : 'queued';

      if (immediate) {
        return;
      }
    }

    if (!this.state.timeoutTrigger || this.control.immediate) {
      return;
    }

    const immediate =
      sameIdentity(this.control.lastSelection?.identity, this.defaultSelection.identity) &&
      this.state.actionMode === ActionMode.Interruptible;

    this.control.desiredSelection = this.timeoutResponse();
    this.control.immediate = immediate;
  }

  private selectFacing(selection: ActionSelection): void {
    this.state.direction =
      this.state.facing === Facing.Right ? ActorDirection.Right : ActorDirection.Left;
    this.control.lastSelection = selection;
  }

  private startSelection(selection: ActionSelection): boolean {
    if (
      (this.state.health === 0 || isNegativeByte(this.state.health)) &&
      this.state.actionMode < ActionMode.Locked &&
      this.control.death !== 'immediate' &&
      this.control.death !== 'guarded'
    ) {
      this.control.death = 'guarded';

      return false;
    }

    this.state.actionMode = ActionMode.Interruptible;
    this.state.motionRate = 0;
    this.state.movingLeft = false;
    this.state.linkedState = 1;
    this.state.boundaryMode = 1;
    this.state.motionPhase = MotionPhase.Inactive;
    this.beginBehavior(selection.behavior);

    return true;
  }

  beginAction(selection: ActionSelection, services: ActorServices): ActorUpdate {
    this.control.desiredSelection = selection;
    this.control.immediate = false;
    this.control.lastSelection = selection;

    if (this.control.requestPolicy === 'interrupt') {
      this.saveCurrentAction();
      this.control.resumeSelection = selection;
    }

    this.selectFacing(selection);

    if (!this.startSelection(selection)) {
      return this.beginAction(this.deathResponse(), services);
    }

    return this.advance(services);
  }

  private refreshAction(services: ActorServices): ActorUpdate {
    const selection = this.readSelection(services.controls);
    const input = selection.identity;

    this.control.lastSelection = selection;
    const facing =
      input.kind === 'input' &&
      input.buttons < ControlButton.Attack &&
      input.buttons & ControlButton.Horizontal
        ? input.buttons & ControlButton.Left
          ? Facing.Left
          : Facing.Right
        : selection.facingOnRefresh;

    if (facing !== undefined && facing !== this.state.facing) {
      this.state.facing = facing;
      this.state.framePhase = 0;
    }

    this.selectFacing(selection);

    if (!this.startSelection(selection)) {
      return this.beginAction(this.deathResponse(), services);
    }

    return this.advance(services);
  }

  advanceAnimation(services: ActorServices): void {
    if (this.state.actionLockTicks >= 2) {
      return;
    }

    if (this.state.frameDuration > 0 && --this.state.frameDuration > 0) {
      return;
    }

    this.game.entities.currentEntitySlot = this.slot;
    this.requestLifecycleAction();
    let result: ActorUpdate;

    if (this.control.immediate) {
      result = this.beginAction(this.control.desiredSelection ?? this.defaultSelection, services);
    } else {
      this.beforeFrame(services);
      result = this.advance(services);
    }

    if (!result.removed) {
      this.game.geometry.updateEntityFrameFromHeight(this.slot);
    }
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
    const attack = 16;

    const identity = this.readSelection(this.services.controls).identity;

    return identity.kind === 'input' && Boolean(identity.buttons & attack);
  }

  linkedActionActive(): boolean {
    return isNegativeByte(requiredAt(this.game.entities.items, this.state.linkedSlot).linkedState);
  }

  randomAtLeast(threshold: number): boolean {
    return this.game.randomInteger(RULES.randomRange) >= threshold;
  }

  decideAfter(perform: () => void, decision: boolean): boolean {
    perform();

    return decision;
  }

  advanceJumpProgress(): boolean {
    this.increaseJumpMomentum();

    return false;
  }

  copyLinkedMotion(): boolean {
    this.copyLinkedMovementFacing();

    return false;
  }

  chooseHeightPhase(): boolean {
    this.chooseRandomHeightPhase();

    return true;
  }

  /**
   * Marks the impact render control and reports whether the actor's artwork has the short action
   * bank. The original also assigned the effect's draw action to the sprite channels; the
   * 320 x 200 indexed picture no longer reads those choices, so only the bank reaches gameplay.
   */
  assignCurrentAssetEffect(): boolean {
    this.game.renderer.rendererControl = ACTOR_RULES.impactRenderControl;

    return hasShortActionBank(this.state.assetVariant);
  }

  /** Whether the player faces right (the original also reassigned the actor's draw action). */
  assignCurrentAssetAction(): boolean {
    return this.playerFacingBelowLeft().below;
  }

  protected *restoreAssetAndRefresh(): ActorSequence {
    const move = COMBAT_MOVES.restoreAssetAndRefresh;

    yield this.presentFrame(move.landing);
    this.replaceAsset(move.restoreVariant);
    yield this.refresh();
  }

  protected *restoreTransformedAsset(): ActorSequence {
    const move = COMBAT_MOVES.restoreTransformedAsset;

    this.restoreEntityInterruptedAssetVariant();

    if (!this.replaceAsset(move.restoreVariant)) {
      yield this.remove();
    } else {
      yield this.presentFrame(move.recover);
      yield this.refresh();
    }
  }
}
