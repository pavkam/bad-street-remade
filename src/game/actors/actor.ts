import { asSigned, requiredNamed } from '../encoding.js';
import { ArtworkVariant, type AssetVariantDefinition } from '../entities/artwork-rules.js';
import type { ActorContext } from './context.js';
import type { InteractionId } from './interactions.js';
import { poseOf } from './pose-ref.js';
import type { PoseRef } from './shared/pose-sheet.js';
import { toFractions, wrapStep } from '../entities/coordinates.js';
import { type Entity, heldArtwork, linkedOf } from '../entities/pool.js';
import { ActionScript, PassCount } from './action-script.js';
import { type ReactionPhase, Reactions } from './reactions.js';
import { ButtonSet } from '../input/control-button.js';
import {
  ActorDirection,
  BoundaryMode,
  Facing,
  facingOf,
  headingOf,
  MotionUpdates,
  oppositeFacing,
} from '../entities/motion-rules.js';
import type { ControlSource } from '../input/controls.js';
import { type ScriptSequence, ScriptSignal } from '../scripting.js';
import { EntityKind } from '../entities/kinds.js';
import {
  type ActionIdentity,
  type ActionPolicy,
  type ActionSelection,
  type ActorBehavior,
  type ActorControl,
  type ActorSignal,
  createActorControl,
  type Impact,
  Interruption,
  LinkedState,
  type RequestPolicy,
  sameIdentity,
  SpawnBehavior,
} from './action.js';
import type { KnownNames } from './names.js';
import type { SoundCueId } from '../audio/sound-cues.js';
import { additionForPoints } from '../session/score-value.js';
import { EXIT_BAND_END_X, EXIT_BAND_START_X, isLeftOf } from '../world/playfield.js';
import { worldCoordinate, wrapPage } from '../world/projection.js';
import { refreshAction } from './action-cycle.js';
import { COMBAT_MOVES } from './shared/combat-moves.js';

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

/** Every decision asks for one draw of this many equally likely values (see `chance`). */
const CHANCE_DRAW_VALUES = 200;
/** A percent is this many of the draw's values: the draw has two for each percent. */
const DRAW_VALUES_PER_PERCENT = 2;
/** Frames a newly spawned actor stays locked before it acts (see `actionLockTicks`). */
const NEW_ACTOR_LOCK_FRAMES = 2;

/**
 * How far a linked actor's bearing point lies from its projected x: this many world units ahead
 * when facing right and as many behind when facing left.
 */
const LINKED_BEARING_UNITS = 66;

/** An actor with no health left (zero or below) has no stamina. */
export function isDepleted(health: number): boolean {
  return health <= 0;
}

export interface LinkedSpawn {
  /** The name of the spawn preset: a shipped one (`SpawnPreset`) or one a family brings. */
  readonly preset: string;
  readonly behavior: SpawnBehavior;
  readonly xOffset: number;
  readonly yOffset: number;
  readonly inheritFacing: boolean;
}
export interface ActorInteraction {
  readonly definition: InteractionId;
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

/**
 * One actor drives one entity record (its slot in the pool) with a running script. A family extends it
 * (through CombatantActor, EffectActor or ScalperBaseActor) and writes the hooks; its moves call the
 * verbs. The engine side at the end is how the roster runs the script; families do not call it.
 */
export abstract class Actor {
  readonly control: ActorControl = createActorControl();
  protected servicesValue: ActorServices | undefined;
  protected readonly reactions = new Reactions();

  protected readonly script = new ActionScript();

  constructor(
    readonly game: ActorContext,
    readonly slot: number,
    readonly state: Entity,
  ) {}

  get removed(): boolean {
    return this.script.removed;
  }

  set removed(removed: boolean) {
    this.script.removed = removed;
  }

  // ---- The hooks a family writes ---------------------------------------------------------------

  abstract initialBehavior(mode: SpawnBehavior): ActionSelection;

  /** What a blow of this kind does to the actor; none (the default) when it does not react to it. */
  impactResponse(_impact: Impact): ActionSelection | undefined {
    return undefined;
  }

  /** What a signal does to the actor; none (the default) when it does not react to it. */
  signalResponse(_signal: ActorSignal): ActionSelection | undefined {
    return undefined;
  }

  /** The action an actor takes when its stamina is gone: it lands and carries on. */
  deathResponse(): ActionSelection {
    return this.select(this.restoreAssetAndRefresh.bind(this), 'death');
  }

  /** The action an actor takes when the stage's timer runs out on it: it lands and carries on. */
  timeoutResponse(): ActionSelection {
    return this.select(this.restoreAssetAndRefresh.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  // ---- The verbs its moves use -------------------------------------------------------------------

  presentFrame(frame: ActorFrame): ScriptSignal {
    if (frame.motion === 'stop') {
      this.state.motion.updatesLeft = undefined;
    } else if (frame.motion !== 'preserve') {
      this.state.motion.speed = toFractions(frame.motion.speed) * this.state.direction;
      this.state.motion.updatesLeft = MotionUpdates.Continuous;
    }

    const { role } = this.state;

    if (role === undefined) {
      throw new Error('A freed slot presents no frame');
    }

    const pose = poseOf(frame.pose, requiredNamed(this.game.roles, role).sheet, this.game.sheets);

    if (this.state.selectedPose !== pose) {
      this.state.selectedPose = pose;
      this.state.poseChanged = true;
    }

    this.state.shownFrame.updatesLeft = frame.hold;
    this.state.shownFrame.justStarted = true;

    if (frame.verticalStep === 'ground') {
      const variant = this.state.artwork;

      if (variant === undefined) {
        throw new Error('Actor has no artwork variant');
      }

      this.state.y = this.game.entities.groundRowOf(variant);
    } else {
      this.state.y = wrapPage(this.state.y + frame.verticalStep);
    }

    this.script.notePresented(frame);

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
    this.state.poseChanged = true;
  }

  face(mode: ActorFacing): void {
    const state = this.state;

    switch (mode) {
      case 'attacker-direction':
      case 'attacker':
        // Takes the heading of the attacker, and 'attacker' also faces it.
        state.direction = state.blow.direction;

        if (mode === 'attacker') {
          state.facing = oppositeFacing(facingOf(state.blow.direction));
        }

        break;
      case 'forward':
      case 'backward': {
        // Faces along the heading, or against it.
        const forward = facingOf(state.direction);

        state.facing = mode === 'backward' ? oppositeFacing(forward) : forward;
        break;
      }

      case 'left':
      case 'reverse':
        // Faces left, or (reversing) against the current heading, and takes that facing as the heading.
        state.facing =
          mode === 'left' || state.direction === ActorDirection.Right ? Facing.Left : Facing.Right;
        state.direction = headingOf(state.facing);
        break;
      case 'linked':
      case 'linked-bearing': {
        // Faces the linked actor, or the point a fixed distance ahead of it (its bearing): it faces
        // left unless it is left of that place on the ring (`isLeftOf`).
        const linked = linkedOf(state);
        const targetX =
          mode === 'linked-bearing'
            ? worldCoordinate(
                linked.seen.projectedX +
                  (linked.facing === Facing.Right ? LINKED_BEARING_UNITS : -LINKED_BEARING_UNITS),
              )
            : linked.seen.projectedX;

        state.facing = isLeftOf(state.seen.projectedX, targetX) ? Facing.Right : Facing.Left;
        state.direction = headingOf(state.facing);
        break;
      }
    }

    state.poseChanged = true;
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

    created.actionMode = Interruption.ByNothing;
    created.actionLockTicks = NEW_ACTOR_LOCK_FRAMES;
    created.direction = this.state.direction;
    this.game.actors.create(free.slot).linkedTo(this.state);
    created.motion.updatesLeft = this.state.motion.updatesLeft;
    created.motion.speed = this.state.motion.speed;
    const facing = spawn.inheritFacing ? this.state.facing : Facing.Right;

    created.facing = facing;
    created.seen.facing = facing;
    const offset =
      facing === Facing.Right
        ? spawn.xOffset
        : wrapPage(heldArtwork(this.state).width - spawn.xOffset - heldArtwork(created).width);
    const signed = asSigned(offset);

    created.x = worldCoordinate(this.state.x + signed);
    created.y = wrapPage(this.state.y + spawn.yOffset);
    this.game.actors.create(free.slot).control.linkedIdentity =
      this.control.lastSelection?.identity ?? null;

    return true;
  }

  strike(interaction: ActorInteraction): boolean {
    const definition = requiredNamed(this.game.interactions, interaction.definition);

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

    linked.blow.direction = this.state.direction;
    linked.blow.anchorShift = interaction.anchor ?? undefined;
    linked.blow.strikerAnchorX = wrapPage(this.state.x);
    this.game.actors.create(found.slot).requestImpact(definition.action);
    linked.blow.by = definition;
    this.game.actors.create(found.slot).linkedTo(this.state);
    this.state.linkedState = LinkedState.Selected;
    this.state.target = linked;
    this.game.actors.create(found.slot).control.linkedIdentity =
      this.control.lastSelection?.identity ?? null;

    return true;
  }

  /** This actor is now linked to `other`: its attacker, spawner or last broadcaster, or the player. */
  linkedTo(other: Entity): void {
    this.state.linked = other;
  }

  broadcast(signal: ActorSignal): void {
    this.requireKnown('signals', signal);

    for (const { slot, entity: other } of this.game.entities.inUse()) {
      if (slot === this.slot || other.artwork === ArtworkVariant.Prop) {
        continue;
      }

      this.game.actors.create(slot).requestSignal(signal);
      this.game.actors.create(slot).linkedTo(this.state);
    }

    this.state.linkedState = LinkedState.Active;
  }

  /** Asks for a cue: it plays only if its priority is higher than the one playing, so a cue already playing is not restarted. */
  sound(cue: SoundCueId): void {
    this.game.audio.play(cue);
  }

  award(points: number): void {
    this.game.score.award(additionForPoints(points), () => this.services.redrawLives());
  }

  loseStamina(damage: number): void {
    this.state.health = Math.max(0, this.state.health - damage);
  }

  /**
   * Takes the artwork `variant`, or goes back to the one held before the last replacement
   * (`'previous'`) or before the transformation (`'untransformed'`).
   */
  replaceAsset(variant: AssetVariantDefinition | 'previous' | 'untransformed'): boolean {
    const wanted = {
      previous: this.state.previousArtwork,
      untransformed: this.state.untransformedArtwork,
    };

    return this.game.entityAssets.replaceEntityAssetVariant(
      this.slot,
      typeof variant === 'string' ? wanted[variant] : variant,
    );
  }

  select(
    behavior: BehaviorFactory,
    identity: string | ActionIdentity,
    policy: ActionPolicy = {},
  ): ActionSelection {
    return {
      ...policy,
      interruption: policy.interruption ?? Interruption.ByAnything,
      allowsLinkedFollowup: policy.allowsLinkedFollowup ?? true,
      identity: typeof identity === 'string' ? { kind: 'intent', name: identity } : identity,
      behavior: {
        create: behavior,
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
    this.reactions.install(phase, test, respond, setAside);
  }

  /** The reaction that runs `exit` once the actor is in the band at the edge of the screen. */
  leaveAtScreenEdge(exit: BehaviorFactory): void {
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), { create: exit });
  }

  stopReaction(phase: ReactionPhase): void {
    this.reactions.remove(phase);
  }

  /**
   * Changes, from this point of the action on, what may interrupt it. A selection declares it for
   * the whole action; this is for a move whose answer changes in the middle.
   */
  setInterruption(interruption: Interruption): void {
    this.state.actionMode = interruption;
  }

  /** The passes of a counted stretch that belongs to one place in one action (see PassCount). */
  countedPasses(passes: number): PassCount {
    return new PassCount(passes);
  }

  /** Whether another pass of a counted stretch follows, after `passes` passes in all (see ActionScript). */
  carriedCountLeft(passes: number): boolean {
    return this.script.carriedCountLeft(passes);
  }

  setAsideAction(): boolean {
    this.script.setAside();

    return true;
  }

  /**
   * True in `percent` rolls of a hundred, from one request for a draw. The draw has 200 values, so
   * the odds come in half percents; 0 or less is never, 100 or more is always. A decision's odds
   * are written this way, never as a threshold on the draw.
   */
  chance(percent: number): boolean {
    return (
      this.game.randomInteger(CHANCE_DRAW_VALUES) >=
      CHANCE_DRAW_VALUES - percent * DRAW_VALUES_PER_PERCENT
    );
  }

  /** How far the player is along the street, in world units. */
  horizontalPlayerDistance(): number {
    return Math.abs(this.state.seen.projectedX - this.game.entities.player.seen.projectedX);
  }

  /**
   * Which side the player is struck from. This compares the two projected positions plainly, not
   * with `isLeftOf` as `face` does: the two decisions differ only when the actors lie on
   * either side of the split (`OFFSCREEN_SPLIT_X`), that is when one of them stands in the off-screen
   * stretch. Whether any play strikes from there is not established, so both stay as they are.
   */
  setPlayerAttackerHeading(): void {
    const player = this.game.entities.playerEntitySlot;

    this.game.entities.slot(player).blow.direction =
      this.state.seen.projectedX < this.game.entities.slot(player).seen.projectedX
        ? ActorDirection.Right
        : ActorDirection.Left;
  }

  /** Whether the linked actor is still doing the action this one was linked to (no input counts as none). */
  linkedCommandMatches(): boolean {
    return sameIdentity(
      this.control.linkedIdentity ?? { kind: 'input', buttons: ButtonSet.none },
      this.game.actors.get(linkedOf(this.state).slot)?.control.lastSelection?.identity,
    );
  }

  /** Ends the update's action and starts the next one: the selection, or the player's input. */
  refresh(): ScriptSignal {
    this.removed = refreshAction(this, this.services).removed;

    return ScriptSignal.Pause;
  }

  /** Goes back to the action that was set aside and carries on where it left off. */
  resume(): ScriptSignal {
    const setAside = this.script.takeSetAside();

    this.control.lastSelection = this.control.resumeSelection;
    this.script.restore(setAside);
    this.removed = this.advance(this.services).removed;

    return ScriptSignal.Pause;
  }

  remove(): ScriptSignal {
    this.services.releaseAsset(this.slot);
    this.game.entities.free(this.slot);
    this.removed = true;

    return ScriptSignal.Continue;
  }

  // ---- Shared by the shipped families; a new enemy has no use for them ----------------------------

  clearBoundaryModeAndCheckExitBand(): boolean {
    this.state.boundaryMode = BoundaryMode.None;
    const x = this.state.seen.projectedX;

    return x > EXIT_BAND_START_X && x < EXIT_BAND_END_X;
  }

  /** Lands, gives back the borrowed artwork and refreshes: the recovery of an actor that cannot be hit this way. */
  *restoreAssetAndRefresh(): ActorSequence {
    const move = COMBAT_MOVES.restoreAssetAndRefresh;

    yield this.presentFrame(move.landing);
    this.replaceAsset(move.restoreVariant);
    yield this.refresh();
  }

  /**
   * Stops with a message naming the kind and the name when `name` is neither shipped nor declared
   * by a family (`FamilyNames`): the types accept any string, so this is where a misspelling shows.
   */
  private requireKnown(group: keyof KnownNames, name: string): void {
    if (!this.game.names[group].has(name)) {
      throw new RangeError(
        `The ${this.state.role ?? 'actor'} was given the ${group.slice(0, -1)} '${name}', which is not a shipped one and which no family declares in names.${group}`,
      );
    }
  }

  /**
   * For an `initialBehavior` that does not read the start it was given: stops with a message
   * naming the kind and the name, instead of starting as another would.
   */
  protected unknownStart(mode: SpawnBehavior): never {
    throw new RangeError(`The ${this.state.role ?? 'actor'} has no start named '${mode}'`);
  }

  // ---- The engine side: starting, running and replacing the script (internal) ---------------------

  initializeBehavior(mode: SpawnBehavior): void {
    this.requireKnown('behaviors', mode);
    const selection = this.initialBehavior(mode);

    this.control.defaultSelection = selection;
    this.control.lastSelection = selection;
    this.control.next = null;
    this.control.pending = null;
    this.control.death = 'none';
    this.setInterruption(selection.interruption);
    this.beginBehavior(selection.behavior);
    // Fixed recovery resumes with the neutral selection until an interruption replaces it.
    this.control.resumeSelection = this.initialBehavior(SpawnBehavior.Default);
  }

  beginBehavior(behavior: ActorBehavior): void {
    this.reactions.remove('always');
    this.script.begin(behavior);
  }

  beforeFrame(services: ActorServices): void {
    this.servicesValue = services;
    this.script.replacement = null;
    const always = this.reactions.fire('always');

    if (always) {
      if (always.setAside) {
        this.setAsideAction();
      }

      this.script.replacement = always.respond;
    }

    const interruptible =
      this.state.actionMode < Interruption.ByNothing ? this.reactions.fire('interruptible') : null;

    if (interruptible) {
      if (interruptible.setAside) {
        this.setAsideAction();
      }

      this.script.replacement = interruptible.respond;
    }

    if (this.script.replacement) {
      this.script.replace(this.script.replacement);
    }
  }

  advance(services: ActorServices): ActorUpdate {
    if (!this.script.running) {
      throw new Error('Actor has no active animation');
    }

    this.servicesValue = services;
    this.script.tick();

    return { kind: 'actor', removed: this.removed };
  }

  get services(): ActorServices {
    if (!this.servicesValue) {
      throw new Error('Actor is outside a simulation update');
    }

    return this.servicesValue;
  }

  dispose(): void {
    this.script.dispose();
    this.reactions.removeAll();
  }

  get defaultSelection(): ActionSelection {
    const selection = this.control.defaultSelection;

    if (!selection) {
      throw new Error('Actor has no default behavior');
    }

    return selection;
  }

  readSelection(_controls: ControlSource): ActionSelection {
    return this.control.next?.selection ?? this.defaultSelection;
  }

  requestSignal(signal: ActorSignal, policy: Exclude<RequestPolicy, 'none'> = 'interrupt'): void {
    this.requireKnown('signals', signal);
    this.control.pending = { selection: this.signalResponse(signal), policy };
  }

  /** Whether a blow of this kind lands on the actor: whether it has a reaction to it. */
  reactsToImpact(impact: Impact): boolean {
    return this.impactResponse(impact) !== undefined;
  }

  requestImpact(impact: Impact): void {
    this.requireKnown('impacts', impact);
    this.control.pending = { selection: this.impactResponse(impact), policy: 'forced' };
  }

  get streetId(): number {
    return this.game.session.active.streetId;
  }
}
