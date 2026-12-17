import type { UnitContext } from './index.js';
import type { Hit } from '../combat/index.js';
import { requiredNamed } from '../utils.js';
import { isSize, type RoomRequest, UnitSize } from './unit-size.js';
import type { UnitSheets } from './cast.js';
import { fightCloudSheet } from './shared/fight-cloud.js';
import type { Pose, PoseRef } from './shared/pose-sheet.js';
import { RULE_GRID_UNITS, toFractions, worldCoordinate, wrapPage, wrapStep } from './world.js';
import { heldWidth, type Interruption, partnerOf, type Slot } from './state.js';
import {
  BoundaryMode,
  Facing,
  facingOf,
  headingOf,
  MotionFrames,
  oppositeFacing,
  UnitDirection,
} from './facing.js';
import type { UnitKind } from './kinds.js';
import {
  type ActionIdentity,
  type ActionPolicy,
  type ActionSelection,
  NO_ORDER,
  sameIdentity,
  SpawnBehavior,
  type UnitBehavior,
} from './action.js';
import type { UnitSignal } from './signal.js';
import type { Impact } from './impact.js';
import type { Track } from '../audio/index.js';
import { EXIT_BAND_END_X, EXIT_BAND_START_X, isLeftOf } from '../streets/landmarks.js';
import { refreshAction } from './action-cycle.js';
import { step } from './shared/frames.js';
import { UnitEngine } from './unit-engine.js';
import { UnitBeat } from './unit-script.js';
import { PassCount } from './pass-count.js';
import type { ReactionPhase } from './reactions.js';

/** What is made for a unit of one kind. */
export type UnitClass = new (game: UnitContext, state: Slot) => Unit;

/** The units a game is built from: the class that plays each unit kind, keyed by kind. */
export type UnitClasses = Readonly<Record<UnitKind, UnitClass>>;

export type UnitMotion = 'stop' | 'preserve' | { readonly speed: number };

export interface UnitFrame {
  /** Which pose the frame shows; the unit keeps the pose it resolves to (see poseOf). */
  readonly pose: PoseRef;
  /** Updates the frame stays on. */
  readonly hold: number;
  readonly verticalStep: number | 'ground';
  readonly motion: UnitMotion;
}

/** An action's script: the steps of one move, which yields its beats and may hand back a `Result`. */
export type UnitSequence<Result = void> = Generator<UnitBeat, Result, undefined>;

/**
 * How far a partner's bearing point lies from its projected x: this many world units ahead
 * when facing right and as many behind when facing left: 33 scene columns, which are 66 world units.
 */
const PARTNER_BEARING_COLUMNS = 33;
const PARTNER_BEARING_UNITS = PARTNER_BEARING_COLUMNS * RULE_GRID_UNITS;

/** A unit with no health left (zero or below) has no stamina. */
export function isDepleted(health: number): boolean {
  return health <= 0;
}

type UnitFacing =
  | 'forward'
  | 'backward'
  | 'partner'
  | 'partner-bearing'
  | 'attacker-direction'
  | 'attacker'
  | 'reverse'
  | 'left';

export type { UnitBehavior } from './action.js';
export type BehaviorFactory = () => UnitSequence;

/** How a unit enters: the script it plays, alone or with the policy it starts under. */
export type Start =
  BehaviorFactory | { readonly play: BehaviorFactory; readonly policy: ActionPolicy };
export type Starts = Readonly<Record<string, Start>>;

/**
 * One unit drives one slot (its slot in the pool) with a running script. A family extends it
 * (through `Fighter`, `Enemy` or `Projectile`, or directly) and writes the hooks; its moves call the
 * verbs. The engine side, `UnitEngine` in `unit-engine.ts`, is how the roster runs the script; families
 * do not call it.
 */
export abstract class Unit extends UnitEngine {
  // ---- The hooks a family writes ---------------------------------------------------------------

  /**
   * The ways the unit can enter, by the name of the start. The action is recorded as `spawn:` and
   * the name of the start (`spawn:default`, `spawn:fast-approach`).
   */
  protected readonly starts: Starts = {};

  /**
   * The script of a unit with one way of entering: it is the start named `default`, so a unit
   * that writes `*begin()` has no `starts` to list. (Several ways to enter are `starts`.)
   */
  protected begin?(): UnitSequence;

  /** Selects the start `mode` names; a name the unit does not list stops (`unknownStart`). */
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

  /** What a blow of this kind does to the unit; none (the default) when it does not react to it. */
  impactResponse(_impact: Impact): ActionSelection | undefined {
    return undefined;
  }

  /** What a signal does to the unit; none (the default) when it does not react to it. */
  signalResponse(_signal: UnitSignal): ActionSelection | undefined {
    return undefined;
  }

  /** The action a unit takes when its stamina is gone: what `whenDead` says. */
  deathResponse(): ActionSelection {
    return this.select(() => this.whenDead(), 'death');
  }

  /** The action a unit takes when the stage's timer runs out on it: what `whenTimedOut` says, facing left. */
  timeoutResponse(): ActionSelection {
    return this.select(() => this.whenTimedOut(), 'timeout', { facingOnRefresh: Facing.Left });
  }

  /** What a unit does when its stamina is gone; an enemy overrides it. Lands and carries on. */
  protected *whenDead(): UnitSequence {
    yield* this.restoreAssetAndRefresh();
  }

  /** What a unit does when the stage's timer runs out on it; an enemy overrides it. Lands and carries on. */
  protected *whenTimedOut(): UnitSequence {
    yield* this.restoreAssetAndRefresh();
  }

  /** Whether it hears what others broadcast. A thrown thing, a heart and a bomb do not. */
  get hearsSignals(): boolean {
    return !isSize(this.state.standing, UnitSize.Prop);
  }

  /** A blow has reached this unit, which it has yet to react to. */
  whenStruck(): void {
    // Most units only react.
  }

  // ---- The verbs its moves use -------------------------------------------------------------------

  presentFrame(frame: UnitFrame): UnitBeat {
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
        throw new Error('Unit has no size');
      }

      this.state.y = this.game.slots.groundRowOf(standing);
    } else {
      this.state.y = wrapPage(this.state.y + frame.verticalStep);
    }

    this.script.notePresented(frame);

    return UnitBeat.Pause;
  }

  /** Presents each frame in turn, pausing after every one. */
  *presentFrames(frames: readonly UnitFrame[]): UnitSequence {
    for (const frame of frames) {
      yield this.presentFrame(frame);
    }
  }

  nudge(delta: number): void {
    // A byte, see `Blow.strikerAnchorX`.
    this.state.horizontalDelta = wrapStep(
      this.state.horizontalDelta + (this.state.direction === UnitDirection.Right ? delta : -delta),
    );
    this.state.poseChanged = true;
  }

  face(mode: UnitFacing): void {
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
          mode === 'left' || state.direction === UnitDirection.Right ? Facing.Left : Facing.Right;
        state.direction = headingOf(state.facing);
        break;
      case 'partner':
      case 'partner-bearing': {
        // Faces the partner unit, or the point a fixed distance ahead of it (its bearing): it faces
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

  /** Strikes with a hit of its own; whether it landed (see `Combat.strike`). */
  strike(hit: Hit): boolean {
    return this.game.combat.strike(this, hit);
  }

  /** This unit is now partnered with `other`: its attacker, spawner or last broadcaster, or the player. */
  takePartner(other: Slot): void {
    this.state.partner = other;
    this.notePartnerWidth(other);
  }

  /** The unit this one threw or struck is now its partner, and knows the action that did it. */
  becomePartnerOf(other: Slot): void {
    const unit = this.game.units.of(other);

    unit.takePartner(this.state);
    unit.control.partnerIdentity = this.control.lastSelection?.identity ?? null;
  }

  /** Tells every other unit in the street something. */
  broadcast(signal: UnitSignal): void {
    this.game.combat.broadcast(this, signal);
  }

  /**
   * Asks for a sound. It is heard only over one of a lower priority (`SoundPriority`), so one already playing
   * is not restarted. The reason says why, to whoever looks into what plays.
   */
  sound(sound: Track, priority: number, reason: string): void {
    this.game.audio.play(sound, priority, reason);
  }

  award(points: number): void {
    if (this.game.play.award(points)) {
      this.services.redrawLives();
    }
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
    respond: UnitBehavior,
    { setAside = false }: { readonly setAside?: boolean } = {},
  ): void {
    this.reactions.install(phase, test, respond, setAside);
  }

  /**
   * The reaction that runs `exit` once the unit is in the band at the edge of the screen; unless told
   * otherwise, the unit is gone there.
   */
  leaveAtScreenEdge(exit: BehaviorFactory = () => this.vanish()): void {
    // The write is the rule, not the test: the unit that waits for the edge is not held inside the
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

  /** Lets the unit go beyond the edges of the field (nothing keeps it inside). */
  roamFreely(): void {
    this.state.boundaryMode = BoundaryMode.Free;
  }

  /** Whether the unit, as it was last drawn, stands in the band at the edge of the screen where it leaves. */
  isInExitBand(): boolean {
    const x = this.state.seen.projectedX;

    return x > EXIT_BAND_START_X && x < EXIT_BAND_END_X;
  }

  /** Lands, gives back the borrowed size and refreshes: the recovery of a unit that cannot be hit this way. */
  *restoreAssetAndRefresh(): UnitSequence {
    yield this.presentFrame(step('stance', { ground: true, stop: true }));
    this.changeSize('previous');
    yield this.refresh();
  }

  /** The whole of an action that ends the unit: it is gone at once. */
  *vanish(): UnitSequence {
    yield this.remove();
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
   * Which side the player is struck from. The original compares the two positions plainly here
   * and from the split for the facing (`isLeftOf`), so the two rules
   * differ when one of the two stands in the off-screen stretch, on either side of the split
   * (`OFFSCREEN_SPLIT_X`). Both stay as they are; `tests/side-rules.test.mjs` pins the case.
   */
  setPlayerAttackerHeading(): void {
    const { player } = this.game.slots;

    player.blow.direction =
      this.state.seen.projectedX < player.seen.projectedX
        ? UnitDirection.Right
        : UnitDirection.Left;
  }

  /** Whether the partner is still doing the action this one was partnered with (nobody asking for anything counts as none). */
  partnerCommandMatches(): boolean {
    return sameIdentity(
      this.control.partnerIdentity ?? NO_ORDER,
      this.game.units.get(partnerOf(this.state).index)?.control.lastSelection?.identity,
    );
  }

  /** Ends the update's action and starts the next one: the selection, or the player's input. */
  refresh(): UnitBeat {
    this.removed = refreshAction(this, this.services).removed;

    return UnitBeat.Pause;
  }

  remove(): UnitBeat {
    this.services.leaveRoom(this.state);
    this.game.slots.free(this.state);
    this.removed = true;

    return UnitBeat.Continue;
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
    throw new RangeError(`The ${this.state.role ?? 'unit'} has no start named '${mode}'`);
  }
}

/** The poses that belong to no kind: any unit may show them. */
const sharedPoses: ReadonlySet<Pose> = new Set(Object.values(fightCloudSheet.poses));

/**
 * The pose a step shows on a unit wearing the sheet of `kind`: a pose object is shown as it
 * is, a reaction role is the pose that sheet gives that part. A move table that several kinds play
 * must name parts, so a pose object of another sheet (except a pose of a shared sheet) is refused: it would show another kind's picture and hurt box.
 */
export function poseOf(ref: PoseRef, kind: UnitKind, sheets: UnitSheets): Pose {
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
