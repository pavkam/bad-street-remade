import { requiredNamed } from '../encoding.js';
import { ActorSize, isSize, type RoomRequest } from '../entities/street-room.js';
import type { InteractionId } from './interactions.js';
import { poseOf } from './pose-ref.js';
import type { PoseRef } from './shared/pose-sheet.js';
import { toFractions, wrapStep } from '../entities/coordinates.js';
import { type Entity, heldWidth, linkedOf } from '../entities/pool.js';
import { PassCount } from './action-script.js';
import type { ReactionPhase } from './reactions.js';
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
import { type ScriptSequence, ScriptSignal } from '../scripting.js';
import { EntityKind } from '../entities/kinds.js';
import {
  type ActionIdentity,
  type ActionPolicy,
  type ActionSelection,
  type ActorBehavior,
  type ActorSignal,
  type Impact,
  Interruption,
  LinkedState,
  sameIdentity,
  SpawnBehavior,
} from './action.js';
import type { SoundCueId } from '../audio/sound-cues.js';
import { EXIT_BAND_END_X, EXIT_BAND_START_X, isLeftOf } from '../world/playfield.js';
import { UNITS_PER_COLUMN, worldCoordinate, wrapPage } from '../world/projection.js';
import { refreshAction } from './action-cycle.js';
import { COMBAT_MOVES } from './shared/combat-moves.js';
import { ActorEngine } from './actor-engine.js';

export type { ActorServices, ActorUpdate } from './actor-engine.js';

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

/** Every decision asks for one draw of this many equally likely values (see `chance`). */
const CHANCE_DRAW_VALUES = 200;
/** A percent is this many of the draw's values: the draw has two for each percent. */
const DRAW_VALUES_PER_PERCENT = 2;
/** Frames a newly spawned actor stays locked before it acts (see `actionLockTicks`). */
const NEW_ACTOR_LOCK_FRAMES = 2;

/**
 * How far a linked actor's bearing point lies from its projected x: this many world units ahead
 * when facing right and as many behind when facing left. The original reads it from a table of two
 * bytes indexed by the linked actor's facing (1000:4ad5 of the facing routine, 4a08 to 4a64): +33
 * and -33 scene columns, which are 66 world units.
 */
const LINKED_BEARING_COLUMNS = 33;
const LINKED_BEARING_UNITS = LINKED_BEARING_COLUMNS * UNITS_PER_COLUMN;

/** An actor with no health left (zero or below) has no stamina. */
export function isDepleted(health: number): boolean {
  return health <= 0;
}

export interface LinkedSpawn {
  /** The name of the spawn preset: a shipped one (`SpawnPreset`) or one a family brings. */
  readonly preset: string;
  readonly behavior: SpawnBehavior;
  readonly xOffset: number;
  /** World units above the thrower's anchor where the thrown thing appears (negative: below it). */
  readonly yOffset: number;
  readonly inheritFacing: boolean;
}
export interface ActorInteraction {
  readonly definition: InteractionId;
  /**
   * How far ahead of the striker the target is held while the hit lasts: where the fist or the foot
   * meets it (world units, along the way the striker faces). `null`: the target is not moved to it.
   */
  readonly contactAhead?: number | null;
}
type ActorFacing =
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

/** How an actor enters: the script it plays, alone or with the policy it starts under. */
export type Start =
  BehaviorFactory | { readonly play: BehaviorFactory; readonly policy: ActionPolicy };
export type Starts = Readonly<Record<string, Start>>;

/**
 * One actor drives one entity record (its slot in the pool) with a running script. A family extends it
 * (through CombatantActor, EffectActor or ScalperBaseActor) and writes the hooks; its moves call the
 * verbs. The engine side, `ActorEngine` in `actor-engine.ts`, is how the roster runs the script; families
 * do not call it.
 */
export abstract class Actor extends ActorEngine {
  // ---- The hooks a family writes ---------------------------------------------------------------

  /**
   * The ways the actor can enter, by the name of the start. The action is recorded as `spawn:` and
   * the name of the start (`spawn:default`, `spawn:fast-approach`).
   */
  protected readonly starts: Starts = {};

  /**
   * The script of an actor with one way of entering: it is the start named `default`, so an actor
   * that writes `*begin()` has no `starts` to list. (Several ways to enter are `starts`.)
   */
  protected begin?(): ActorSequence;

  /** Whether the player cannot lift this kind: he strains against it and collapses, and it shakes off a transformation. */
  readonly tooHeavyToLift: boolean = false;

  /** Whether holding this kind makes the player's hold answer with a speech bubble. */
  readonly answersHoldWithBubble: boolean = false;

  /** Selects the start `mode` names; a name the actor does not list stops (`unknownStart`). */
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    const begin = this.begin?.bind(this);
    const start = Object.hasOwn(this.starts, mode)
      ? this.starts[mode]
      : mode === SpawnBehavior.Default
        ? begin
        : undefined;

    if (start === undefined) {
      return this.unknownStart(mode);
    }

    const { play, policy } =
      typeof start === 'function' ? { play: start, policy: undefined } : start;

    return this.select(play, `spawn:${mode}`, policy);
  }

  /** What a blow of this kind does to the actor; none (the default) when it does not react to it. */
  impactResponse(_impact: Impact): ActionSelection | undefined {
    return undefined;
  }

  /** What a signal does to the actor; none (the default) when it does not react to it. */
  signalResponse(_signal: ActorSignal): ActionSelection | undefined {
    return undefined;
  }

  /** The action an actor takes when its stamina is gone: what `whenDead` says. */
  deathResponse(): ActionSelection {
    return this.select(() => this.whenDead(), 'death');
  }

  /** The action an actor takes when the stage's timer runs out on it: what `whenTimedOut` says, facing left. */
  timeoutResponse(): ActionSelection {
    return this.select(() => this.whenTimedOut(), 'timeout', { facingOnRefresh: Facing.Left });
  }

  /** What an actor does when its stamina is gone; an enemy overrides it. Lands and carries on. */
  protected *whenDead(): ActorSequence {
    yield* this.restoreAssetAndRefresh();
  }

  /** What an actor does when the stage's timer runs out on it; an enemy overrides it. Lands and carries on. */
  protected *whenTimedOut(): ActorSequence {
    yield* this.restoreAssetAndRefresh();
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
      const standing = this.state.standing;

      if (standing === undefined) {
        throw new Error('Actor has no size');
      }

      this.state.y = this.game.entities.groundRowOf(standing);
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
    // A byte, see `Blow.strikerAnchorX`.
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
        // A bearing past the world's end aims at the other end of the ring.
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
    const created = this.game.entities.highestFreeEntity();

    if (
      created === undefined ||
      this.game.entityAssets.initializeEntityFromDescriptor(
        created,
        spawn.preset,
        spawn.behavior,
      ) === 'retry'
    ) {
      return false;
    }

    created.actionMode = Interruption.ByNothing;
    created.actionLockTicks = NEW_ACTOR_LOCK_FRAMES;
    created.direction = this.state.direction;
    this.game.actors.of(created).linkedTo(this.state);
    created.motion.updatesLeft = this.state.motion.updatesLeft;
    created.motion.speed = this.state.motion.speed;
    const facing = spawn.inheritFacing ? this.state.facing : Facing.Right;

    created.facing = facing;
    created.seen.facing = facing;
    // Facing left, the thrown thing is placed from the thrower's far edge back to its own far edge.
    const offset =
      facing === Facing.Right
        ? spawn.xOffset
        : heldWidth(this.state) - spawn.xOffset - heldWidth(created);

    // The thrown thing appears across the world's seam when its thrower stands within reach of it.
    created.x = worldCoordinate(this.state.x + offset);
    // Rows count down the page: one thrown from the bottom row appears at the top (as the ball does, below).
    created.y = wrapPage(this.state.y - spawn.yOffset);
    this.game.actors.of(created).control.linkedIdentity =
      this.control.lastSelection?.identity ?? null;

    return true;
  }

  strike(interaction: ActorInteraction): boolean {
    const definition = requiredNamed(this.game.interactions, interaction.definition);

    const linked = this.game.geometry.findEntityForInteraction(this.state, definition);

    if (linked === undefined) {
      return false;
    }

    if (linked !== this.game.entities.player) {
      this.game.hud.opponent = linked;
    }

    if (linked.role === EntityKind.Granny) {
      this.game.purse.grow();
    }

    linked.blow.direction = this.state.direction;
    linked.blow.anchorShift = interaction.contactAhead ?? undefined;
    // A byte, see `Blow.strikerAnchorX`.
    linked.blow.strikerAnchorX = wrapPage(this.state.x);
    this.game.actors.of(linked).requestImpact(definition.action);
    linked.blow.by = definition;
    this.game.actors.of(linked).linkedTo(this.state);
    this.state.linkedState = LinkedState.Selected;
    this.state.target = linked;
    this.game.actors.of(linked).control.linkedIdentity =
      this.control.lastSelection?.identity ?? null;

    return true;
  }

  /** This actor is now linked to `other`: its attacker, spawner or last broadcaster, or the player. */
  linkedTo(other: Entity): void {
    this.state.linked = other;
    this.noteLinkedWidth(other);
  }

  broadcast(signal: ActorSignal): void {
    for (const other of this.game.entities.inUse()) {
      if (other === this.state || isSize(other.standing, ActorSize.Prop)) {
        continue;
      }

      this.game.actors.of(other).requestSignal(signal);
      this.game.actors.of(other).linkedTo(this.state);
    }

    this.state.linkedState = LinkedState.Active;
  }

  /** Asks for a cue: it plays only if its priority is higher than the one playing, so a cue already playing is not restarted. */
  sound(cue: SoundCueId): void {
    this.game.audio.play(cue);
  }

  award(points: number): void {
    if (this.game.score.award(points).bonusLife) {
      this.services.redrawLives();
    }
  }

  loseStamina(damage: number): void {
    this.state.health = Math.max(0, this.state.health - damage);
  }

  /**
   * Takes another size, or goes back to the size and place held before the last change
   * (`'previous'`: the place it stood in is tried first).
   */
  changeSize(size: RoomRequest | 'previous'): boolean {
    const { previousStanding } = this.state;

    return this.game.entityAssets.changeSize(
      this.state,
      size === 'previous'
        ? previousStanding && { size: previousStanding.size, prefer: previousStanding.place }
        : size,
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
    // The write is the rule, not the test: the actor that waits for the edge is not held inside the
    // field, and it is made so on every update because a knockback in between holds it again.
    this.react(
      'always',
      () => {
        this.stopHoldingInsideField();

        return this.isInExitBand();
      },
      { create: exit },
    );
  }

  /** Lets the actor go beyond the edges of the field (nothing keeps it inside). */
  stopHoldingInsideField(): void {
    this.state.boundaryMode = BoundaryMode.None;
  }

  /** Whether the actor, as it was last drawn, stands in the band at the edge of the screen where it leaves. */
  isInExitBand(): boolean {
    const x = this.state.seen.projectedX;

    return x > EXIT_BAND_START_X && x < EXIT_BAND_END_X;
  }

  /** Lands, gives back the borrowed size and refreshes: the recovery of an actor that cannot be hit this way. */
  *restoreAssetAndRefresh(): ActorSequence {
    const move = COMBAT_MOVES.restoreAssetAndRefresh;

    yield this.presentFrame(move.landing);
    this.changeSize(move.restoreSize);
    yield this.refresh();
  }

  stopReaction(phase: ReactionPhase): void {
    this.reactions.remove(phase);
  }

  /**
   * Says, from this point of the action on, what may interrupt it. An action says it itself: it
   * begins broken by anything, and a script that is not (a blow's reaction, a thrown blade) says so
   * in its first line; one whose answer changes in the middle says it again there.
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

  setAsideAction(resumeWith?: ActionSelection): boolean {
    if (resumeWith) {
      this.control.resumeSelection = resumeWith;
    }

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
    const { player } = this.game.entities;

    player.blow.direction =
      this.state.seen.projectedX < player.seen.projectedX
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

    this.control.lastSelection =
      this.control.resumeSelection ?? this.initialBehavior(SpawnBehavior.Default);
    this.script.restore(setAside);
    this.removed = this.advance(this.services).removed;

    return ScriptSignal.Pause;
  }

  remove(): ScriptSignal {
    this.services.leaveRoom(this.state);
    this.game.entities.free(this.state);
    this.removed = true;

    return ScriptSignal.Continue;
  }

  // ---- For the family checks, not for moves -----------------------------------------------------

  /**
   * The width the linked actor holds, noted when it links (a strike, a broadcast) and when it is read.
   * A linked actor that has since left answers its last width, as the original's byte stays in the
   * freed slot.
   */
  private linkedWidth = 0;

  /** The linked actor's width: the one it holds, or the last it held when it has left. */
  protected noteLinkedWidth(linked: Entity): number {
    if (linked.standing !== undefined) {
      this.linkedWidth = heldWidth(linked);
    }

    return this.linkedWidth;
  }

  /**
   * For an `initialBehavior` that does not read the start it was given: stops with a message
   * naming the kind and the name, instead of starting as another would.
   */
  protected unknownStart(mode: SpawnBehavior): never {
    throw new RangeError(`The ${this.state.role ?? 'actor'} has no start named '${mode}'`);
  }
}
