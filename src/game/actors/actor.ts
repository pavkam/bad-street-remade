import { requiredAt, signedByte } from '../encoding.js';
import { ArtworkVariant, type AssetVariantDefinition, NO_LANE } from '../entities/artwork-rules.js';
import type { ActorContext } from './context.js';
import { poseOf } from './pose-ref.js';
import type { PoseRef } from './shared/pose-sheet.js';
import { toSubpixels, wrapStep } from '../entities/coordinates.js';
import { type Entity, FLOOR_ROW, heldArtwork } from '../entities/pool.js';
import {
  ActorDirection,
  BoundaryMode,
  Facing,
  FramePhase,
  MotionPhase,
} from '../entities/motion-rules.js';
import { EntityRole, isUnusedEntityRole } from '../entities/entity-slots.js';
import type { ControlSource } from '../input/controls.js';
import { Script, type ScriptSequence, ScriptSignal } from '../scripting.js';
import { EntityKind } from '../entities/kinds.js';
import type { SpawnPreset } from '../entities/spawn-presets.js';
import {
  type ActionIdentity,
  ActionMode,
  type ActionPolicy,
  type ActionSelection,
  type ActorBehavior,
  type ActorControl,
  type ActorSignal,
  createActorControl,
  type Impact,
  LinkedState,
  type RequestPolicy,
  sameIdentity,
  SpawnBehavior,
} from './action.js';
import { type SoundCueId, SoundSequence } from '../audio/sound-cues.js';
import { additionForPoints } from '../session/score-value.js';
import { sceneCoordinate, worldCoordinate } from '../world/projection.js';
import { refreshAction } from './action-cycle.js';
import { COMBAT_MOVES } from './shared/combat-moves.js';

const HEIGHT_PERIOD = 256;

export type ActorMotion = 'stop' | 'preserve' | { readonly speed: number };

export interface ActorFrame {
  /** Which pose the frame shows; the entity keeps the pose it resolves to (see poseOf). */
  readonly pose: PoseRef;
  /** Updates the frame stays on. */
  readonly hold: number;
  readonly verticalStep: number | 'ground';
  readonly motion: ActorMotion;
}

export type ActorSequence = ScriptSequence;

export interface ActorServices {
  releaseAsset(slot: number): void;
  readonly controls: ControlSource;
  redrawLives(): void;
}

export interface ActorUpdate {
  readonly kind: 'actor';
  readonly removed: boolean;
}

/** The renderer's response count after the player's attacker heading is set from an actor. */
const SIDE_RESPONSE_RENDERER_COUNT = 20;
/** Projected x, in world units, that an actor must be strictly between to count as in its exit band. */
const EXIT_BAND_START = 338;
const EXIT_BAND_END = 442;

/** The range of the random draw behind every "at least this threshold" decision. */
export const RANDOM_RANGE = 200;
/** Updates a newly linked actor stays locked before it acts. */
const NEW_ACTOR_LOCK_TICKS = 2;

/**
 * How far a linked actor's bearing point lies from its projected x: 66 world units ahead when
 * facing right and 66 behind when facing left (the original stores the latter as 223 of 256 on its
 * page of pixels, which is -33 there).
 */
const LINKED_BEARING_DISTANCE = 66;
/** Linked bearings are compared in a world whose wrap point sits at this x (see `face`). */
const COMPARISON_ORIGIN = 390;

/** An actor with no health left (zero or below) has no stamina. */
export function isDepleted(health: number): boolean {
  return health <= 0;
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
  /** The linked entity's anchor to measure the reach from instead of this actor's own. */
  readonly anchor?: number | null;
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

export type { ActorBehavior } from './action.js';
export type BehaviorFactory = () => ActorSequence;
type ReactionPhase = 'always' | 'interruptible';

interface ActorReaction {
  readonly test: () => boolean;
  respond: ActorBehavior;
  /** Keep the action it interrupts, to resume it later (setAsideAction), before replacing it. */
  readonly setAside: boolean;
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
  readonly lastFrame: ActorFrame | null;
}

/**
 * One actor drives one entity record (its slot in the pool) with a running script. A family extends it
 * (through CombatantActor, EffectActor or ScalperBaseActor) and writes the hooks; its moves call the
 * verbs. The engine side at the end is how the roster runs the script; families do not call it.
 */
export abstract class Actor {
  readonly control: ActorControl = createActorControl();
  protected sequence: Script | undefined;
  protected servicesValue: ActorServices | undefined;
  framesPresented = 0;
  removed = false;
  lastFrame: ActorFrame | null = null;
  protected readonly reactions: Record<ReactionPhase, ActorReaction | null> = {
    always: null,
    interruptible: null,
  };

  private behaviorValue: ActorBehavior | null = null;
  private replacement: ActorBehavior | null = null;
  protected suspended: SuspendedAction | ActorBehavior | null = null;
  private repetition: { remaining: number } | null = null;

  constructor(
    readonly game: ActorContext,
    readonly slot: number,
    readonly state: Entity,
  ) {}

  get running(): boolean {
    return this.sequence !== undefined;
  }

  // ---- The hooks a family writes ---------------------------------------------------------------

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

  // ---- The verbs its moves use -------------------------------------------------------------------

  presentFrame(frame: ActorFrame): ScriptSignal {
    if (frame.motion === 'stop') {
      this.state.motionPhase = MotionPhase.Inactive;
    } else if (frame.motion !== 'preserve') {
      this.state.motionRate = toSubpixels(frame.motion.speed);
      this.state.movingLeft = this.state.direction === ActorDirection.Left;
      this.state.motionPhase = MotionPhase.Continuous;
    }

    const pose = poseOf(
      frame.pose,
      requiredAt(this.game.roles, this.state.role).sheet,
      this.game.sheets,
    );

    if (this.state.selectedPose !== pose) {
      this.state.selectedPose = pose;
      this.state.framePhase = FramePhase.Pending;
    }

    this.state.frameDuration = frame.hold;
    this.state.frameStarted = true;

    if (frame.verticalStep === 'ground') {
      const variant = this.state.artwork;

      if (variant === undefined) {
        throw new Error('Actor has no artwork variant');
      }

      const lane = variant.spawnLane;

      this.state.y = lane >= NO_LANE ? FLOOR_ROW : this.game.entities.laneGroundRow(lane);
    } else {
      this.state.y =
        (((this.state.y + frame.verticalStep) % HEIGHT_PERIOD) + HEIGHT_PERIOD) % HEIGHT_PERIOD;
    }

    this.lastFrame = frame;
    this.framesPresented++;

    return ScriptSignal.Pause;
  }

  /** Presents each frame in turn, pausing after every one. */
  *presentFrames(frames: readonly ActorFrame[]): ActorSequence {
    for (const frame of frames) {
      yield this.presentFrame(frame);
    }
  }

  nudge(delta: number): void {
    this.state.horizontalDelta = wrapStep(
      this.state.horizontalDelta + (this.state.direction === ActorDirection.Right ? delta : -delta),
    );
    this.state.framePhase = FramePhase.Pending;
  }

  face(mode: ActorFacing): void {
    const state = this.state;

    switch (mode) {
      case 'attacker-direction':
      case 'attacker':
        // Takes the heading of the attacker, and 'attacker' also faces it.
        state.direction = state.attackerHeading;

        if (mode === 'attacker') {
          state.facing = state.attackerHeading === ActorDirection.Left ? Facing.Right : Facing.Left;
        }

        break;
      case 'forward':
      case 'backward': {
        // Faces along the heading, or against it.
        const forward = state.direction === ActorDirection.Right ? Facing.Right : Facing.Left;

        state.facing =
          mode === 'backward' ? (forward === Facing.Right ? Facing.Left : Facing.Right) : forward;
        break;
      }

      case 'left':
      case 'reverse':
        // Faces left, or (reversing) against the current heading, and takes that facing as the heading.
        state.facing =
          mode === 'left' || state.direction === ActorDirection.Right ? Facing.Left : Facing.Right;
        state.direction =
          state.facing === Facing.Right ? ActorDirection.Right : ActorDirection.Left;
        break;
      case 'linked':
      case 'linked-bearing': {
        // Faces the linked actor, or the point a fixed distance ahead of it (its bearing). Both
        // positions are measured from this point of the world before they are compared, so the
        // comparison turns at the world's wrap point at x = 390 rather than at 0.
        const linked = state.linked;
        const origin = COMPARISON_ORIGIN;
        const targetX =
          mode === 'linked-bearing'
            ? worldCoordinate(
                linked.projectedX +
                  (linked.facing === Facing.Right
                    ? LINKED_BEARING_DISTANCE
                    : -LINKED_BEARING_DISTANCE),
              )
            : linked.projectedX;

        this.game.entities.interactionFar = worldCoordinate(targetX - origin);
        state.facing =
          worldCoordinate(state.projectedX - origin) >= worldCoordinate(targetX - origin)
            ? Facing.Left
            : Facing.Right;
        state.direction = state.facing === Facing.Left ? ActorDirection.Left : ActorDirection.Right;
        break;
      }
    }

    state.framePhase = FramePhase.Pending;
  }

  launch(spawn: LinkedSpawn): boolean {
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

    const created = this.game.entities.slot(free.slot);

    created.actionMode = ActionMode.Locked;
    created.actionLockTicks = NEW_ACTOR_LOCK_TICKS;
    created.direction = this.state.direction;
    this.game.entities.linkTo(created, this.state);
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
            heldArtwork(this.state).width - spawn.xOffset - heldArtwork(created).width,
          );
    const signed = signedByte(offset);

    created.x = worldCoordinate(this.state.x + signed);
    created.y = sceneCoordinate(this.state.y + spawn.yOffset);
    this.game.actors.create(free.slot).control.linkedIdentity =
      this.control.lastSelection?.identity ?? null;

    return true;
  }

  strike(interaction: ActorInteraction): boolean {
    const definition = requiredAt(this.game.interactions, interaction.definition);

    const found = this.game.geometry.findEntityForInteraction(this.slot, definition);

    if (!found.found) {
      return false;
    }

    const linked = this.game.entities.slot(found.slot);

    if (found.slot !== this.game.entities.playerEntitySlot) {
      this.game.hud.opponentSlot = found.slot;
    }

    if (linked.role === EntityKind.Granny) {
      this.game.purse.grow();
    }

    linked.attackerHeading = this.state.direction;
    linked.linkedAnchorDelta = interaction.anchor ?? null;
    linked.linkedAnchorX = sceneCoordinate(this.state.x);
    this.game.actors.create(found.slot).requestImpact(definition.action);
    linked.struckBy = definition;
    this.game.entities.linkTo(linked, this.state);
    this.state.linkedState = LinkedState.Selected;
    this.state.target = linked;
    this.game.actors.create(found.slot).control.linkedIdentity =
      this.control.lastSelection?.identity ?? null;

    return true;
  }

  broadcast(signal: ActorSignal): void {
    for (let slot = this.game.entities.items.length - 1; slot >= 0; slot--) {
      const other = this.game.entities.slot(slot);

      if (
        slot === this.slot ||
        isUnusedEntityRole(other.role) ||
        other.artwork === ArtworkVariant.Prop
      ) {
        continue;
      }

      this.game.actors.create(slot).requestSignal(signal);
      this.game.entities.linkTo(other, this.state);
    }

    this.state.linkedState = LinkedState.Active;
  }

  /** Asks for a cue: it plays only if its priority is higher than the one playing, so a cue already playing is not restarted. */
  sound(cue: SoundCueId): void {
    const current = this.game.audio.soundSequence;

    if (
      requiredAt(this.game.audio.sequencePriorities, cue) >
      requiredAt(this.game.audio.sequencePriorities, current)
    ) {
      this.game.audio.soundSequence = cue;
      this.game.audio.initializedSoundSequence = SoundSequence.None;
    }
  }

  award(points: number): void {
    this.game.score.award(additionForPoints(points), () => this.services.redrawLives());
  }

  loseStamina(damage: number): void {
    this.state.health = Math.max(0, this.state.health - damage);
  }

  replaceAsset(variant: AssetVariantDefinition | 'previous'): boolean {
    return this.game.entityAssets.replaceEntityAssetVariant(
      this.slot,
      variant === 'previous' ? this.state.previousArtwork : variant,
    );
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

  /**
   * Installs the one reaction of a phase: from the next update on, when `test` holds, `respond`
   * replaces the action. A test only asks. A reaction that has to keep the action it interrupts, so
   * that it can be resumed, says so with `setAside`.
   */
  react(
    phase: ReactionPhase,
    test: () => boolean,
    respond: ActorBehavior,
    { setAside = false }: { readonly setAside?: boolean } = {},
  ): void {
    this.reactions[phase] = { test, respond, setAside };
  }

  /** The reaction that runs `exit` once the actor is in the band at the edge of the screen. */
  leaveAtScreenEdge(exit: BehaviorFactory): void {
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), { create: exit });
  }

  stopReaction(phase: ReactionPhase): void {
    this.reactions[phase] = null;
  }

  /**
   * Whether another pass of a counted stretch follows, after `passes` passes in all. The count is one
   * per actor, shared by every stretch it runs, and only a new selection (beginBehavior) starts it
   * again: a reaction that replaces the action in the middle of a count does not, so the next
   * stretch carries on with what is left. The original does the same, and the shipped moves depend
   * on it: the granny's patrol laps are used up by the shakes, hovers and turns inside its reward
   * check; the gorilla's throws leave their count to its retreat walks; the scalper's player
   * encounter, which a reaction starts, finishes the walks its patrol had begun. A new enemy
   * should count its own passes with an ordinary `for` loop and not use this.
   */
  sharedCountLeft(passes: number): boolean {
    // The count is stored as the passes after the first two (the first call sets it, true).
    if (!this.repetition) {
      this.repetition = { remaining: passes - 2 };

      return true;
    }

    if (this.repetition.remaining > 0) {
      this.repetition.remaining--;

      return true;
    }

    this.repetition = null;

    return false;
  }

  setAsideAction(): boolean {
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

  /**
   * True in `percent` rolls of a hundred: the draw (0 to 199) is among the top `percent` percent of
   * its range. A decision's odds are written this way, never as the draw's threshold.
   */
  chance(percent: number): boolean {
    return this.randomAtLeast(RANDOM_RANGE - percent * 2);
  }

  randomAtLeast(threshold: number): boolean {
    return this.game.randomInteger(RANDOM_RANGE) >= threshold;
  }

  /** How far the player is along the street, in world units. */
  horizontalPlayerDistance(): number {
    return Math.abs(this.state.projectedX - this.game.entities.player.projectedX);
  }

  setPlayerAttackerHeading(): void {
    const player = this.game.entities.playerEntitySlot;

    this.game.entities.slot(player).attackerHeading =
      this.state.projectedX < this.game.entities.slot(player).projectedX
        ? ActorDirection.Right
        : ActorDirection.Left;
    this.game.renderer.requestResponse(SIDE_RESPONSE_RENDERER_COUNT);
  }

  /** Whether the linked actor is still doing the action this one was linked to (no input counts as none). */
  linkedCommandMatches(): boolean {
    return sameIdentity(
      this.control.linkedIdentity ?? { kind: 'input', buttons: 0 },
      this.game.actors.get(this.state.linked.slot)?.control.lastSelection?.identity,
    );
  }

  /** Ends the update's action and starts the next one: the selection, or the player's input. */
  refresh(): ScriptSignal {
    this.removed = refreshAction(this, this.services).removed;

    return ScriptSignal.Pause;
  }

  /** Goes back to the action that was set aside and carries on where it left off. */
  resume(): ScriptSignal {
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

    this.removed = this.advance(this.services).removed;

    return ScriptSignal.Pause;
  }

  remove(): ScriptSignal {
    this.services.releaseAsset(this.slot);
    this.state.artwork = undefined;
    this.state.role = EntityRole.Unused;
    this.removed = true;

    return ScriptSignal.Continue;
  }

  // ---- Shared by the shipped families; a new enemy has no use for them ----------------------------

  clearBoundaryModeAndCheckExitBand(): boolean {
    this.state.boundaryMode = BoundaryMode.None;
    const x = this.state.projectedX;

    return x > EXIT_BAND_START && x < EXIT_BAND_END;
  }

  /** Lands, gives back the borrowed artwork and refreshes: the recovery of an actor that cannot be hit this way. */
  *restoreAssetAndRefresh(): ActorSequence {
    const move = COMBAT_MOVES.restoreAssetAndRefresh;

    yield this.presentFrame(move.landing);
    this.replaceAsset(move.restoreVariant);
    yield this.refresh();
  }

  // ---- The engine side: starting, running and replacing the script (internal) ---------------------

  initializeBehavior(mode: SpawnBehavior): void {
    const selection = this.initialBehavior(mode);

    this.control.defaultSelection = selection;
    this.control.lastSelection = selection;
    this.control.desiredSelection = selection;
    this.control.pending = null;
    this.control.immediate = false;
    this.control.death = 'none';
    this.beginBehavior(selection.behavior);
    // Fixed recovery resumes with the neutral selection until an interruption replaces it.
    this.control.resumeSelection = this.initialBehavior(SpawnBehavior.Default);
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

  start(): void {
    this.stop();
    this.framesPresented = 0;
    this.removed = false;
    this.lastFrame = null;

    if (!this.behaviorValue) {
      throw new Error('Actor has no behavior');
    }

    this.sequence = new BehaviorScript(this.behaviorValue.create);
  }

  stop(): void {
    this.sequence?.cancel();
    this.sequence = undefined;
  }

  beforeFrame(services: ActorServices): void {
    this.servicesValue = services;
    this.replacement = null;
    const always = this.reactions.always;

    if (always?.test()) {
      if (always.setAside) {
        this.setAsideAction();
      }

      this.replacement = always.respond;
      this.reactions.always = null;
    }

    const interruptible = this.reactions.interruptible;

    if (this.state.actionMode < ActionMode.Locked && interruptible?.test()) {
      if (interruptible.setAside) {
        this.setAsideAction();
      }

      this.replacement = interruptible.respond;
      this.reactions.interruptible = null;
    }

    if (this.replacement) {
      this.replaceBehavior(this.replacement);
    }
  }

  advance(services: ActorServices): ActorUpdate {
    if (!this.sequence) {
      throw new Error('Actor has no active animation');
    }

    this.servicesValue = services;
    this.sequence.tick();

    return { kind: 'actor', removed: this.removed };
  }

  get services(): ActorServices {
    if (!this.servicesValue) {
      throw new Error('Actor is outside a simulation update');
    }

    return this.servicesValue;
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

  get defaultSelection(): ActionSelection {
    const selection = this.control.defaultSelection;

    if (!selection) {
      throw new Error('Actor has no default behavior');
    }

    return selection;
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

  protected unsupportedResponse(
    identity: string | ActionIdentity,
    policy: ActionPolicy = {},
  ): ActionSelection {
    return this.select(this.restoreAssetAndRefresh.bind(this), identity, {
      ...policy,
      acceptsRequest: false,
    });
  }

  get streetId(): number {
    return this.game.session.active.streetId;
  }

  get rewardThreshold(): number {
    return this.game.entities.rewardThreshold;
  }
}
