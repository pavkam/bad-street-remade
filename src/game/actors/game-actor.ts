import { FACING_RELATIVE_OFFSETS, VARIANT_TIMERS } from '../../data/entity-rules.js';
import { requiredAt } from '../encoding.js';
import {
  ActionMode,
  ControlButton,
  Facing,
  isUnusedEntityRole,
  MotionPhase,
  SoundSequence,
} from '../game-rules.js';
import type { ControlSource } from '../input/controls.js';
import { Script } from '../scripting.js';
import { EntityKind } from '../entities/kinds.js';
import type { SpawnPreset } from '../entities/spawn_presets.js';
import type { ActorBehavior } from './action.js';
import {
  type ActionIdentity,
  type ActionPolicy,
  type ActionSelection,
  type ActorControl,
  type ActorSignal,
  createActorControl,
  type Impact,
  type RequestPolicy,
  sameIdentity,
  SpawnBehavior,
} from './action.js';
import { Actor, type ActorSequence, type ActorServices, type ActorUpdate } from './actor.js';

const RULES = {
  coordinatePeriod: 256,
  worldWidth: 512,
  randomRange: 200,
  assetFree: 255,
  directSpriteVariant: 9,
  maximumBonus: 27,
  interactionBonus: 3,
  requestMarker: 128,
  linkedActive: 254,
  linkedSelected: 255,
  linkedIdle: 1,
  linkedGeometryNone: 128,
  lockNewActor: 2,
  extraLifeBand: 100,
  preservedWorkspaceHigh: 65280,
  soundSelectionMask: 127,
  soundSameSelection: 128,
} as const;

export type BehaviorFactory = () => ActorSequence;
export type { ActorBehavior } from './action.js';
export type ReactionPhase = 'always' | 'interruptible';
interface ActorReaction {
  readonly test: () => boolean;
  respond: ActorBehavior;
}

export interface LinkedSpawn {
  readonly preset: SpawnPreset;
  readonly behavior: SpawnBehavior;
  readonly xOffset: number;
  readonly yOffset: number;
  readonly inheritFacing: boolean;
}
export interface ActorInteraction {
  readonly definition: number;
  readonly anchor: number | null;
}
export type ActorFacing =
  | 'forward'
  | 'backward'
  | 'linked'
  | 'linked-bearing'
  | 'attacker-direction'
  | 'attacker'
  | 'reverse'
  | 'left';

function sceneCoordinate(value: number): number {
  return ((value % RULES.coordinatePeriod) + RULES.coordinatePeriod) % RULES.coordinatePeriod;
}

function worldCoordinate(value: number): number {
  return ((value % RULES.worldWidth) + RULES.worldWidth) % RULES.worldWidth;
}

function decimalPair(value: number): number {
  const decimal = 10;
  const nibble = 16;

  return Math.floor(value / decimal) * nibble + (value % decimal);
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
  readonly lastFrame: Actor<string>['lastFrame'];
}

/** Native action ownership: reactions select methods, and suspended generators retain local progress. */

import { ANIMATION_CONTENT as combatContent } from '../../data/actor-animations/combat.js';
import { ANIMATION_CONTENT as bulldogContent } from '../../data/actor-animations/bulldog.js';
import { ACTOR_RULES } from './rule-values.js';

export abstract class GameActor extends Actor<string> {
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
    return this.unsupportedResponse('death', { allowsLinkedFollowup: false });
  }

  protected timeoutResponse(): ActionSelection {
    return this.unsupportedResponse('timeout', {
      allowsLinkedFollowup: false,
      facingOnRefresh: Facing.Left,
    });
  }

  readonly control: ActorControl = createActorControl();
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
    const ready = linked === RULES.linkedIdle || linked === RULES.linkedActive;
    const reaction = this.reactions.always;

    if (ready && reaction) {
      reaction.respond = {
        name: 'refreshInput',
        create: () => this.refreshSelection(),
      };
    }

    return ready || linked < RULES.linkedActive;
  }

  private *refreshSelection(): ActorSequence {
    yield this.refresh();
  }

  linkedRecoveryIdle(): boolean {
    const linked = requiredAt(this.game.entities.items, this.state.linkedSlot).linkedState;
    const reaction = this.reactions.always;

    if (linked === RULES.linkedIdle && reaction) {
      reaction.respond = {
        name: 'restoreTransformedAsset',
        create: () => this.restoreTransformed(),
      };
    }

    return linked <= 0 || linked === RULES.linkedIdle;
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
    policy: ActionPolicy = { allowsLinkedFollowup: true },
  ): ActionSelection {
    return {
      ...policy,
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
    policy: ActionPolicy = { allowsLinkedFollowup: true },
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
    if (this.state.health === 0 || this.state.health >= RULES.requestMarker) {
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
    this.state.direction = this.state.facing === Facing.Right ? 0 : RULES.assetFree;
    this.control.lastSelection = selection;
  }

  private startSelection(selection: ActionSelection): boolean {
    if (
      (this.state.health === 0 || this.state.health >= RULES.requestMarker) &&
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
    return (
      requiredAt(this.game.entities.items, this.state.linkedSlot).linkedState >= RULES.requestMarker
    );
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

  assignCurrentAssetEffect(): boolean {
    return this.selectEntityAssetActionWithRendererFlag((variant, action) =>
      this.game.assetActions.configureEntityAssetAndActions(variant, action),
    );
  }

  assignCurrentAssetAction(): boolean {
    return this.selectEntityAssetActionAndComparePlayerFacing((variant, action) => {
      this.game.assetActions.configureEntityAssetAndActions(variant, action);
    }).below;
  }

  sound(selection: number): void {
    const selected = selection % RULES.soundSameSelection;
    const current = this.game.audio.soundSequence;
    const oldPriority = requiredAt(this.game.audio.sequencePriorities, current);

    this.game.renderer.workspace.sourceOrOverlay =
      (this.game.renderer.workspace.sourceOrOverlay & RULES.preservedWorkspaceHigh) | oldPriority;

    if (
      !(selection >= RULES.soundSameSelection && selected === current) &&
      requiredAt(this.game.audio.sequencePriorities, selected) > oldPriority
    ) {
      this.game.audio.soundSequence = selected;
      this.game.audio.initializedSoundSequence = SoundSequence.None;
    }
  }

  award(points: number): void {
    this.game.score.addPackedBcdScore(
      {
        low: decimalPair(points % RULES.extraLifeBand),
        middle: decimalPair(Math.floor(points / RULES.extraLifeBand)),
      },
      () => this.services.redrawLives(),
    );
  }

  hurt(damage: number): void {
    this.state.health = Math.max(0, this.state.health - damage);
  }

  replaceAsset(variant: number | 'previous'): boolean {
    return this.game.entityAssets.replaceEntityAssetVariant(
      this.slot,
      variant === 'previous' ? this.state.previousAssetVariant : variant,
    );
  }

  nudge(delta: number): void {
    this.state.horizontalDelta = sceneCoordinate(
      this.state.horizontalDelta + (this.state.direction === 0 ? delta : -delta),
    );
    this.state.framePhase = 0;
  }

  face(mode: ActorFacing): void {
    if (mode === 'attacker-direction' || mode === 'attacker') {
      this.state.direction = this.state.side;

      if (mode === 'attacker') {
        this.state.facing = this.state.side >= RULES.requestMarker ? Facing.Right : Facing.Left;
      }
    } else if (mode === 'forward' || mode === 'backward') {
      const forward = this.state.direction === 0 ? Facing.Right : Facing.Left;

      this.state.facing =
        mode === 'forward' ? forward : forward === Facing.Right ? Facing.Left : Facing.Right;
    } else if (mode === 'left' || mode === 'reverse') {
      this.state.facing =
        mode === 'left' || this.state.direction === 0 ? Facing.Left : Facing.Right;
      this.state.direction = this.state.facing === Facing.Right ? 0 : RULES.assetFree;
    } else {
      const linked = requiredAt(this.game.entities.items, this.state.linkedSlot);
      const origin = 195;
      const targetX =
        mode === 'linked-bearing'
          ? sceneCoordinate(linked.projectedX + requiredAt(FACING_RELATIVE_OFFSETS, linked.facing))
          : linked.projectedX;

      this.game.entities.interactionFar = sceneCoordinate(targetX - origin);
      this.state.facing =
        sceneCoordinate(this.state.projectedX - origin) >= sceneCoordinate(targetX - origin)
          ? Facing.Left
          : Facing.Right;
      this.state.direction = this.state.facing === Facing.Left ? RULES.assetFree : 0;
    }

    this.state.framePhase = 0;
  }

  broadcast(signal: ActorSignal): void {
    for (let slot = this.game.entities.items.length - 1; slot >= 0; slot--) {
      const other = requiredAt(this.game.entities.items, slot);

      if (
        slot === this.slot ||
        isUnusedEntityRole(other.role) ||
        other.assetVariant === RULES.directSpriteVariant
      ) {
        continue;
      }

      this.game.actors.create(slot).requestSignal(signal);
      other.linkedSlot = this.slot;
    }

    this.state.linkedState = RULES.linkedActive;
  }

  spawn(spawn: LinkedSpawn): boolean {
    const free = this.game.entities.findFreeEntitySlot();

    if (
      !free.found ||
      !this.game.entityAssets.initializeEntityFromDescriptor(
        free.slot,
        spawn.preset,
        spawn.behavior,
      ).accepted
    ) {
      return false;
    }

    const created = requiredAt(this.game.entities.items, free.slot);

    created.actionMode = ActionMode.Locked;
    created.actionLockTicks = RULES.lockNewActor;
    created.direction = this.state.direction;
    created.linkedSlot = this.slot;
    created.motionPhase = this.state.motionPhase;
    created.motionRate = this.state.motionRate;
    created.movingLeft = this.state.movingLeft;
    const facing = spawn.inheritFacing ? this.state.facing : Facing.Right;

    created.facing = facing;
    created.geometryFacing = facing;
    const offset =
      facing === Facing.Right
        ? spawn.xOffset
        : sceneCoordinate(
            requiredAt(this.game.definitions.variants, this.state.assetVariant).linkedAnchorWidth -
              spawn.xOffset -
              requiredAt(this.game.definitions.variants, created.assetVariant).linkedAnchorWidth,
          );
    const signed = offset >= RULES.requestMarker ? offset - RULES.coordinatePeriod : offset;

    created.x = worldCoordinate(this.state.x + signed);
    created.y = sceneCoordinate(this.state.y + spawn.yOffset);
    this.game.actors.create(free.slot).control.linkedIdentity =
      this.control.lastSelection?.identity ?? null;

    return true;
  }

  interact(interaction: ActorInteraction): boolean {
    const definition = requiredAt(this.game.definitions.interactions, interaction.definition);

    const found = this.game.geometry.findEntityForDescriptor(
      this.slot,
      interaction.definition,
      definition.action,
    );

    if (!found.found) {
      return false;
    }

    const linked = requiredAt(this.game.entities.items, found.slot);

    if (found.slot !== this.game.entities.playerEntitySlot) {
      this.game.hud.opponentSlot = found.slot;
    }

    if (linked.role === EntityKind.Granny) {
      this.game.session.active.bonusCounter = Math.min(
        this.game.session.active.bonusCounter + RULES.interactionBonus,
        RULES.maximumBonus,
      );
    }

    linked.side = this.state.direction;
    linked.linkedAnchorDelta = interaction.anchor ?? RULES.linkedGeometryNone;
    linked.linkedAnchorX = sceneCoordinate(this.state.x);
    this.game.actors.create(found.slot).requestImpact(definition.action);
    linked.interactionDescriptor = interaction.definition;
    linked.linkedSlot = this.slot;
    this.state.linkedState = RULES.linkedSelected;
    this.state.targetSlot = found.slot;
    this.game.actors.create(found.slot).control.linkedIdentity =
      this.control.lastSelection?.identity ?? null;

    return true;
  }

  alignLinkedAnchor(frame: number): void {
    if (this.state.linkedAnchorDelta === RULES.linkedGeometryNone) {
      return;
    }

    const linked = requiredAt(this.game.entities.items, this.state.linkedSlot);
    const ownX = sceneCoordinate(this.state.x);
    const correction =
      linked.geometryFacing === Facing.Right
        ? this.state.linkedAnchorX +
          this.state.linkedAnchorDelta -
          this.game.geometry.measureNearAnchor(this.slot, frame) -
          ownX
        : this.state.linkedAnchorX +
          requiredAt(this.game.definitions.variants, linked.assetVariant).linkedAnchorWidth -
          this.state.linkedAnchorDelta -
          this.game.geometry.measureFarAnchor(this.slot, frame) -
          ownX;

    this.state.horizontalDelta = sceneCoordinate(this.state.horizontalDelta + correction);
  }

  protected *restoreAssetAndRefresh(): ActorSequence {
    yield this.presentFrame(combatContent.restoreAssetAndRefresh.frames[0]);
    this.replaceAsset(combatContent.restoreAssetAndRefresh.variants[0]);
    yield this.refresh();
  }

  protected *restoreTransformedAsset(): ActorSequence {
    this.restoreEntityInterruptedAssetVariant();

    if (!this.replaceAsset(combatContent.restoreTransformedAsset.variants[0])) {
      yield this.remove();
    } else {
      yield this.presentFrame(combatContent.restoreTransformedAsset.frames[0]);
      yield this.refresh();
    }
  }

  protected *bulldogApproach(): ActorSequence {
    this.react(
      'interruptible',
      () => this.comparePlayerHorizontalDistanceWithStageThreshold().near,
      { name: 'bulldogNearAttack', create: () => this.bulldogNearAttack() },
    );

    cycle1: for (;;) {
      yield* this.bulldogHop();
      this.face('linked');
      continue cycle1;
    }
  }

  protected *bulldogNearAttack(): ActorSequence {
    yield this.presentFrame(bulldogContent.bulldogNearAttack.frames[0]);
    yield* this.bulldogLeapAttack();
    phase1: {
      if (this.randomAtLeast(bulldogContent.bulldogNearAttack.randomThresholds[0])) {
        break phase1;
      } else {
        yield* this.bulldogSoundAttack();
        yield* this.bulldogStandingAttack();
        yield* this.bulldogStandingAttack();
        break phase1;
      }
    }

    yield this.refresh();
  }

  protected *bulldogStandingAttack(): ActorSequence {
    yield this.presentFrame(bulldogContent.bulldogStandingAttack.frames[0]);
    this.face('reverse');
    yield this.presentFrame(bulldogContent.bulldogStandingAttack.frames[1]);
    yield this.presentFrame(bulldogContent.bulldogStandingAttack.frames[2]);
    yield this.presentFrame(bulldogContent.bulldogStandingAttack.frames[3]);
    this.face('reverse');
    yield this.presentFrame(bulldogContent.bulldogStandingAttack.frames[4]);
    yield this.presentFrame(bulldogContent.bulldogStandingAttack.frames[5]);
    yield this.presentFrame(bulldogContent.bulldogStandingAttack.frames[6]);
    this.face('reverse');
  }

  protected *bulldogSoundAttack(): ActorSequence {
    cycle1: for (;;) {
      this.sound(bulldogContent.bulldogSoundAttack.sounds[0]);
      yield this.presentFrame(bulldogContent.bulldogSoundAttack.frames[0]);
      yield this.presentFrame(bulldogContent.bulldogSoundAttack.frames[1]);

      if (this.repeat(bulldogContent.bulldogSoundAttack.repeatCounts[0])) {
        continue cycle1;
      } else {
        return;
      }
    }
  }

  protected *bulldogLeapAttack(): ActorSequence {
    yield this.presentFrame(bulldogContent.bulldogLeapAttack.frames[0]);
    this.react(
      'interruptible',
      () =>
        this.decideAfter(() => {
          this.saveCurrentAction();
        }, true),
      { name: 'bulldogLinkedAttack', create: () => this.bulldogLinkedAttack() },
    );
    yield this.presentFrame(bulldogContent.bulldogLeapAttack.frames[1]);
    yield this.presentFrame(bulldogContent.bulldogLeapAttack.frames[2]);
    yield this.presentFrame(bulldogContent.bulldogLeapAttack.frames[3]);
    yield this.presentFrame(bulldogContent.bulldogLeapAttack.frames[4]);
    yield this.presentFrame(bulldogContent.bulldogLeapAttack.frames[5]);
    yield this.presentFrame(bulldogContent.bulldogLeapAttack.frames[6]);
    yield this.presentFrame(bulldogContent.bulldogLeapAttack.frames[7]);
    yield this.presentFrame(bulldogContent.bulldogLeapAttack.frames[8]);
    this.stopReaction('interruptible');
    yield this.presentFrame(bulldogContent.bulldogLeapAttack.frames[9]);
    yield this.presentFrame(bulldogContent.bulldogLeapAttack.frames[10]);
  }

  protected *bulldogLinkedAttack(): ActorSequence {
    if (!this.interact(bulldogContent.bulldogLinkedAttack.interactions[0])) {
      this.react(
        'interruptible',
        () =>
          this.decideAfter(() => {
            this.saveCurrentAction();
          }, true),
        { name: 'bulldogLinkedAttack', create: () => this.bulldogLinkedAttack() },
      );
      yield this.resume();
    } else {
      yield this.presentFrame(bulldogContent.bulldogLinkedAttack.frames[0]);
      this.face('reverse');
      yield* this.bulldogHop();
      yield* this.bulldogHop();
      yield this.refresh();
    }
  }

  protected *bulldogHop(): ActorSequence {
    this.face('forward');
    yield this.presentFrame(bulldogContent.bulldogHop.frames[0]);
    yield this.presentFrame(bulldogContent.bulldogHop.frames[1]);
    yield this.presentFrame(bulldogContent.bulldogHop.frames[2]);
    yield this.presentFrame(bulldogContent.bulldogHop.frames[3]);
    yield this.presentFrame(bulldogContent.bulldogHop.frames[4]);
    yield this.presentFrame(bulldogContent.bulldogHop.frames[5]);
    yield this.presentFrame(bulldogContent.bulldogHop.frames[6]);
  }

  increaseJumpMomentum(): number {
    const total = this.game.entities.jumpMomentum + ACTOR_RULES.jumpMomentumStep;
    const progress = total > ACTOR_RULES.byteMask ? ACTOR_RULES.byteMask : total;

    this.game.entities.jumpMomentum = progress & ACTOR_RULES.byteMask;

    return progress;
  }

  setPlayerSideFromEntityProjectedX(): void {
    const player = this.game.entities.playerEntitySlot;

    requiredAt(this.game.entities.items, player).side =
      (this.state.projectedX < requiredAt(this.game.entities.items, player).projectedX
        ? 0
        : ACTOR_RULES.byteMask) & ACTOR_RULES.byteMask;
    this.game.renderer.rendererResponseCount = ACTOR_RULES.impactResponseFrames;
  }

  compareLinkedEntityCommand(): {
    matches: boolean;
    command: ActionIdentity | null;
  } {
    const command = this.control.linkedIdentity;

    return {
      command,
      matches: sameIdentity(
        command ?? { kind: 'input', buttons: 0 },
        this.game.actors.get(this.state.linkedSlot)?.control.lastSelection?.identity,
      ),
    };
  }

  restoreEntityInterruptedAssetVariant(): void {
    this.state.previousAssetVariant = this.state.retainedAssetVariant & ACTOR_RULES.byteMask;
  }

  horizontalPlayerDistance(): number {
    return Math.abs(
      this.state.projectedX -
        requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).projectedX,
    );
  }

  copyLinkedMovementFacing(): boolean {
    const linked = requiredAt(this.game.entities.items, this.state.linkedSlot);

    this.state.movingLeft = linked.facing === Facing.Left;

    return this.state.movingLeft;
  }

  chooseRandomHeightPhase(): number {
    const index = this.game.randomInteger(ACTOR_RULES.heightPhaseChoices);

    this.game.entities.verticalPhase = index & ACTOR_RULES.byteMask;

    return index;
  }

  snapshotFacingAndSuppressBoundaryMode(): void {
    this.game.entities.facingSnapshot = this.state.facing;
    this.state.boundaryMode = 0;
  }

  comparePlayerHorizontalDistanceWithStageThreshold(): {
    distance: number;
    near: boolean;
    threshold: number;
  } {
    const distance = this.horizontalPlayerDistance();
    const threshold = requiredAt(VARIANT_TIMERS, this.game.session.active.variant);

    return { distance, near: distance < threshold, threshold };
  }

  clearBoundaryModeAndCheckExitBand(): boolean {
    this.state.boundaryMode = 0;
    const x = this.state.projectedX;

    return x > ACTOR_RULES.despawnBandStart && x < ACTOR_RULES.despawnBandEnd;
  }

  selectEntityAssetActionAndComparePlayerFacing(
    assign: (variant: number, action: number) => void,
  ): {
    below: boolean;
    equal: boolean;
  } {
    assign(this.state.assetVariant, ACTOR_RULES.assetActionOverride);
    const facing = requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).facing;

    return { below: facing < Facing.Left, equal: facing === Facing.Left };
  }

  selectEntityAssetActionWithRendererFlag(
    assign: (
      variant: number,
      action: number,
    ) => {
      shortBank: boolean;
    },
  ): boolean {
    this.game.renderer.rendererControl = ACTOR_RULES.impactRenderControl;

    return assign(this.state.assetVariant, ACTOR_RULES.assetEffectOverride).shortBank;
  }
}
