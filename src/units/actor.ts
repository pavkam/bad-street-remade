import { heldStrike } from '../sounds/held-strike.js';
import { Screen } from '../rendering/screen.js';
import { requiredNamed } from '../utils.js';
import { ActorSize, isSize } from './actor-size.js';
import type { RoomRequest } from '../streets/street-room.js';
import type { InteractionId } from './interactions.js';
import type { ActorSheets } from './cast.js';
import { fightCloudSheet } from './shared/fight-cloud.js';
import type { Pose, PoseRef } from './shared/pose-sheet.js';
import { toFractions, worldCoordinate, wrapPage, wrapStep } from './world.js';
import { ActionLock, heldWidth, HoldState, Interruption, partnerOf, type Slot } from './slots.js';
import { ButtonSet } from './controls.js';
import {
  ActorDirection,
  BoundaryMode,
  Facing,
  facingOf,
  headingOf,
  MotionFrames,
  oppositeFacing,
} from './facing.js';
import { ActorKind } from './kinds.js';
import {
  type ActionIdentity,
  type ActionPolicy,
  type ActionSelection,
  type ActorBehavior,
  type ActorSignal,
  type Impact,
  sameIdentity,
  SpawnBehavior,
} from './action.js';
import { type GameSound, Strength } from '../sounds/game-sound.js';
import { EXIT_BAND_END_X, EXIT_BAND_START_X, isLeftOf } from './landmarks.js';
import { refreshAction } from './action-cycle.js';
import { type ShiftedFrame, step } from './shared/frames.js';
import { ActorBeat, ActorEngine, PassCount, type ReactionPhase } from './actor-engine.js';

export type { ActorServices, ActorUpdate } from './actor-engine.js';

export type ActorMotion = 'stop' | 'preserve' | { readonly speed: number };

export interface ActorFrame {
  /** Which pose the frame shows; the actor keeps the pose it resolves to (see poseOf). */
  readonly pose: PoseRef;
  /** Updates the frame stays on. */
  readonly hold: number;
  readonly verticalStep: number | 'ground';
  readonly motion: ActorMotion;
}

/** An action's script: the steps of one move, which yields its beats and may hand back a `Result`. */
export type ActorSequence<Result = void> = Generator<ActorBeat, Result, undefined>;

/** Every decision asks for one draw of this many equally likely values (see `chance`). */
const CHANCE_DRAW_VALUES = 200;
/** A percent is this many of the draw's values: the draw has two for each percent. */
const DRAW_VALUES_PER_PERCENT = 2;

/**
 * How far a partner's bearing point lies from its projected x: this many world units ahead
 * when facing right and as many behind when facing left: 33 scene columns, which are 66 world units.
 */
const PARTNER_BEARING_COLUMNS = 33;
const PARTNER_BEARING_UNITS = PARTNER_BEARING_COLUMNS * Screen.SCENE_COLUMN_UNITS;

/** An actor with no health left (zero or below) has no stamina. */
export function isDepleted(health: number): boolean {
  return health <= 0;
}

interface LaunchedSpawn {
  /** What appears: a kind with one spawn, named like it (a `companion`, a thrown thing). */
  readonly kind: ActorKind;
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
  | 'partner'
  | 'partner-bearing'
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
 * One actor drives one slot (its slot in the pool) with a running script. A family extends it
 * (through `Fighter`, `Enemy` or `Projectile`, or directly) and writes the hooks; its moves call the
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

  presentFrame(frame: ActorFrame): ActorBeat {
    if (frame.motion === 'stop') {
      this.state.motion.framesLeft = undefined;
    } else if (frame.motion !== 'preserve') {
      this.state.motion.speed = toFractions(frame.motion.speed) * this.state.direction;
      this.state.motion.framesLeft = MotionFrames.Continuous;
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

    this.state.shownFrame.framesLeft = frame.hold;
    this.state.shownFrame.justStarted = true;

    if (frame.verticalStep === 'ground') {
      const standing = this.state.standing;

      if (standing === undefined) {
        throw new Error('Actor has no size');
      }

      this.state.y = this.game.slots.groundRowOf(standing);
    } else {
      this.state.y = wrapPage(this.state.y + frame.verticalStep);
    }

    this.script.notePresented(frame);

    return ActorBeat.Pause;
  }

  /** Presents each frame in turn, pausing after every one. */
  *presentFrames(frames: readonly ActorFrame[]): ActorSequence {
    for (const frame of frames) {
      yield this.presentFrame(frame);
    }
  }

  /** Shows each step's pose after its shift, striking with `hit` after every pose when given. */
  *playSteps(steps: readonly ShiftedFrame[], hit?: ActorInteraction): ActorSequence {
    for (const { frame, shiftBefore } of steps) {
      if (shiftBefore !== undefined) {
        this.nudge(shiftBefore);
      }

      yield this.presentFrame(frame);

      if (hit !== undefined) {
        this.strike(hit);
      }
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
      case 'partner':
      case 'partner-bearing': {
        // Faces the partner actor, or the point a fixed distance ahead of it (its bearing): it faces
        // left unless it is left of that place on the ring (`isLeftOf`).
        const partner = partnerOf(state);
        // A bearing past the world's end aims at the other end of the ring.
        const targetX =
          mode === 'partner-bearing'
            ? worldCoordinate(
                partner.seen.projectedX +
                  (partner.facing === Facing.Right
                    ? PARTNER_BEARING_UNITS
                    : -PARTNER_BEARING_UNITS),
              )
            : partner.seen.projectedX;

        state.facing = isLeftOf(state.seen.projectedX, targetX) ? Facing.Right : Facing.Left;
        state.direction = headingOf(state.facing);
        break;
      }
    }

    state.poseChanged = true;
  }

  launch(spawn: LaunchedSpawn): boolean {
    const created = this.game.slots.highestFree();
    const thrown = requiredNamed(this.game.spawns, spawn.kind);

    if (
      created === undefined ||
      this.game.spawner.spawn(created, thrown, spawn.behavior) === 'retry'
    ) {
      return false;
    }

    created.actionMode = Interruption.ByNothing;
    created.actionLockTicks = ActionLock.MadeByActor;
    created.direction = this.state.direction;
    this.becomePartnerOf(created);
    created.motion.framesLeft = this.state.motion.framesLeft;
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

    return true;
  }

  strike(interaction: ActorInteraction): boolean {
    const definition = requiredNamed(this.game.interactions, interaction.definition);

    const struck = this.game.geometry.findStruck(this.state, definition);

    if (struck === undefined) {
      return false;
    }

    if (struck !== this.game.slots.player) {
      this.game.onStruck(struck);
    }

    if (struck.role === ActorKind.Granny) {
      this.game.purse.grow();
    }

    struck.blow.direction = this.state.direction;
    struck.blow.anchorShift = interaction.contactAhead ?? undefined;
    // A byte, see `Blow.strikerAnchorX`.
    struck.blow.strikerAnchorX = wrapPage(this.state.x);
    this.game.actors.of(struck).requestImpact(definition.action);
    struck.blow.by = definition;
    this.becomePartnerOf(struck);
    this.state.holdState = HoldState.Selected;
    this.state.target = struck;

    return true;
  }

  /** Lines the partner's anchor up with `pose`'s: the held and pushed victims use the player's. */
  alignPartnerAnchor(pose: Pose): void {
    if (this.state.blow.anchorShift === undefined) {
      return;
    }

    const partner = partnerOf(this.state);
    // A byte, see `Blow.strikerAnchorX`.
    const ownX = wrapPage(this.state.x);
    const correction =
      partner.seen.facing === Facing.Right
        ? this.state.blow.strikerAnchorX +
          this.state.blow.anchorShift -
          this.game.geometry.measureNearAnchor(this.state, pose) -
          ownX
        : this.state.blow.strikerAnchorX +
          this.notePartnerWidth(partner) -
          this.state.blow.anchorShift -
          this.game.geometry.measureFarAnchor(this.state, pose) -
          ownX;

    // A byte, see `Blow.strikerAnchorX`: a correction past 127 turns into a step the other way.
    this.state.horizontalDelta = wrapStep(this.state.horizontalDelta + correction);
  }

  /** This actor is now partnered with `other`: its attacker, spawner or last broadcaster, or the player. */
  takePartner(other: Slot): void {
    this.state.partner = other;
    this.notePartnerWidth(other);
  }

  /** The actor this one threw or struck is now its partner, and knows the action that did it. */
  private becomePartnerOf(other: Slot): void {
    const actor = this.game.actors.of(other);

    actor.takePartner(this.state);
    actor.control.partnerIdentity = this.control.lastSelection?.identity ?? null;
  }

  broadcast(signal: ActorSignal): void {
    for (const other of this.game.slots.inUse()) {
      if (other === this.state || isSize(other.standing, ActorSize.Prop)) {
        continue;
      }

      const actor = this.game.actors.of(other);

      actor.requestSignal(signal);
      actor.takePartner(this.state);
    }

    this.state.holdState = HoldState.Active;
  }

  /** Asks for a sound: it plays only if it is stronger than the one playing, so one already playing is not restarted. */
  sound(sound: GameSound | undefined): void {
    const { audio } = this.game;

    if (sound && sound.strength > (audio.playing?.strength ?? Strength.Theme)) {
      audio.playEffect(sound);
    }
  }

  /** Ends the sound of a held strike, which plays on until the hold is over. */
  endHeldStrikeSound(): void {
    this.game.audio.stopEffect(heldStrike);
  }

  award(points: number): void {
    if (this.game.play.award(points)) {
      this.services.redrawLives();
    }
  }

  loseStamina(damage: number): void {
    this.state.health = Math.max(0, this.state.health - damage);
  }

  /** Whether the actor's stamina has run out (see isDepleted). */
  isStaminaDepleted(): boolean {
    return isDepleted(this.state.health);
  }

  /**
   * Takes another size, or goes back to the size and place held before the last change
   * (`'previous'`: the place it stood in is tried first).
   */
  changeSize(size: RoomRequest | 'previous'): boolean {
    const { previousStanding } = this.state;

    return this.game.spawner.changeSize(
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

  /**
   * The reaction that runs `exit` once the actor is in the band at the edge of the screen; unless told
   * otherwise, the actor is gone there.
   */
  leaveAtScreenEdge(exit: BehaviorFactory = () => this.vanish()): void {
    // The write is the rule, not the test: the actor that waits for the edge is not held inside the
    // field, and it is made so on every update because a knockback in between holds it again.
    this.react(
      'always',
      () => {
        this.roamFreely();

        return this.isInExitBand();
      },
      { create: exit },
    );
  }

  /** Lets the actor go beyond the edges of the field (nothing keeps it inside). */
  roamFreely(): void {
    this.state.boundaryMode = BoundaryMode.Free;
  }

  /** Whether the actor, as it was last drawn, stands in the band at the edge of the screen where it leaves. */
  isInExitBand(): boolean {
    const x = this.state.seen.projectedX;

    return x > EXIT_BAND_START_X && x < EXIT_BAND_END_X;
  }

  /** Lands, gives back the borrowed size and refreshes: the recovery of an actor that cannot be hit this way. */
  *restoreAssetAndRefresh(): ActorSequence {
    yield this.presentFrame(step('stance', { ground: true, stop: true }));
    this.changeSize('previous');
    yield this.refresh();
  }

  /** The whole of an action that ends the actor: it is gone at once. */
  *vanish(): ActorSequence {
    yield this.remove();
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
   * True in `percent` rolls of a hundred, from one request for a draw. The draw has 200 values, as
   * the original's has (it compared the draw with a threshold of 200 less two for each percent), so
   * the odds come in half percents; 0 or less is never, 100 or more is always. A decision's odds
   * are written this way, never as a threshold on the draw.
   */
  chance(percent: number): boolean {
    return (
      this.game.randomInteger(CHANCE_DRAW_VALUES) >=
      CHANCE_DRAW_VALUES - percent * DRAW_VALUES_PER_PERCENT
    );
  }

  /**
   * Which side the player is struck from. The original compares the two positions plainly here
   * and from the split for the facing (`isLeftOf`), so the two rules
   * differ when one of the two stands in the off-screen stretch, on either side of the split
   * (`OFFSCREEN_SPLIT_X`). Both stay as they are; `tests/side-rules.test.mjs` pins the case.
   */
  setPlayerAttackerHeading(): void {
    const { player } = this.game.slots;

    player.blow.direction =
      this.state.seen.projectedX < player.seen.projectedX
        ? ActorDirection.Right
        : ActorDirection.Left;
  }

  /** Whether the partner is still doing the action this one was partnered with (no input counts as none). */
  partnerCommandMatches(): boolean {
    return sameIdentity(
      this.control.partnerIdentity ?? { kind: 'input', buttons: ButtonSet.none },
      this.game.actors.get(partnerOf(this.state).index)?.control.lastSelection?.identity,
    );
  }

  /** Ends the update's action and starts the next one: the selection, or the player's input. */
  refresh(): ActorBeat {
    this.removed = refreshAction(this, this.services).removed;

    return ActorBeat.Pause;
  }

  /** Goes back to the action that was set aside and carries on where it left off. */
  resume(): ActorBeat {
    const setAside = this.script.takeSetAside();

    this.control.lastSelection =
      this.control.resumeSelection ?? this.initialBehavior(SpawnBehavior.Default);
    this.script.restore(setAside);
    this.removed = this.advance(this.services).removed;

    return ActorBeat.Pause;
  }

  remove(): ActorBeat {
    this.services.leaveRoom(this.state);
    this.game.slots.free(this.state);
    this.removed = true;

    return ActorBeat.Continue;
  }

  // ---- For the family checks, not for moves -----------------------------------------------------

  /**
   * The width the partner holds, noted when it takes a partner (a strike, a broadcast) and when it is read.
   * A partner that has since left answers its last width, as the original's byte stays in the
   * freed slot.
   */
  private partnerWidth = 0;

  /** The partner's width: the one it holds, or the last it held when it has left. */
  protected notePartnerWidth(partner: Slot): number {
    if (partner.standing !== undefined) {
      this.partnerWidth = heldWidth(partner);
    }

    return this.partnerWidth;
  }

  /**
   * For an `initialBehavior` that does not read the start it was given: stops with a message
   * naming the kind and the name, instead of starting as another would.
   */
  protected unknownStart(mode: SpawnBehavior): never {
    throw new RangeError(`The ${this.state.role ?? 'actor'} has no start named '${mode}'`);
  }
}

/** The poses that belong to no kind: any actor may show them. */
const sharedPoses: ReadonlySet<Pose> = new Set(Object.values(fightCloudSheet.poses));

/**
 * The pose a step shows on an actor wearing the sheet of `kind`: a pose object is shown as it
 * is, a reaction role is the pose that sheet gives that part. A move table that several kinds play
 * must name parts, so a pose object of another sheet (except a pose of a shared sheet) is refused: it would show another kind's picture and hurt box.
 */
export function poseOf(ref: PoseRef, kind: ActorKind, sheets: ActorSheets): Pose {
  if (typeof ref === 'string') {
    const found = sheets.poses[kind]?.reactions[ref];

    if (found === undefined) {
      throw new RangeError(`Kind ${kind} has no ${ref} pose`);
    }

    return found;
  }

  if (sheets.sheetOfPose.get(ref) !== kind && !sharedPoses.has(ref)) {
    throw new RangeError(
      `Kind ${kind} cannot show a pose of kind ${String(sheets.sheetOfPose.get(ref))}: the move needs a reaction role`,
    );
  }

  return ref;
}
