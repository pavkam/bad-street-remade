import type { UnitContext } from './index.js';
import type { Hit } from './hit.js';
import { HoldState } from './hold.js';
import { reaches } from './reach.js';
import { requiredNamed } from '../utils.js';
import { isSize, type RoomRequest, UnitSize } from './unit-size.js';
import { toFractions, wrapPage, wrapStep } from './world.js';
import { Interruption, partnerOf, type Slot } from './state.js';
import { Facing, MotionFrames, UnitDirection } from './facing.js';
import type { UnitKind } from './kinds.js';
import {
  type ActionIdentity,
  type ActionPolicy,
  type ActionSelection,
  NO_ORDER,
  sameIdentity,
  SpawnBehavior,
  type Starts,
  type UnitBehavior,
} from './action.js';
import type { UnitSignal } from './signal.js';
import type { Impact } from './impact.js';
import type { Track } from '../audio/index.js';
import { refreshAction } from './action-cycle.js';
import { step, type UnitFrame } from './shared/frames.js';
import { UnitEngine } from './unit-engine.js';
import { type BehaviorFactory, UnitBeat, type UnitSequence } from './unit-script.js';
import { PassCount } from './pass-count.js';
import type { ReactionPhase } from './reactions.js';
import { Partnership } from './partnership.js';
import { poseOf } from './pose-of.js';
import * as screenEdge from './screen-edge.js';
import { type Turn, turn } from './turning.js';

/** What is made for a unit of one kind. */
export type UnitClass = new (game: UnitContext, state: Slot) => Unit;

/** The units a game is built from: the class that plays each unit kind, keyed by kind. */
export type UnitClasses = Readonly<Record<UnitKind, UnitClass>>;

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

  /** The action that answers a blow of this kind; none (the default) when the unit does not react to it. */
  answerToImpact(_impact: Impact): ActionSelection | undefined {
    return undefined;
  }

  /** The action that answers a signal; none (the default) when the unit does not react to it. */
  answerToSignal(_signal: UnitSignal): ActionSelection | undefined {
    return undefined;
  }

  /** The action a unit takes when its stamina is gone: what `whenDead` says. */
  answerToDeath(): ActionSelection {
    return this.select(() => this.whenDead(), 'death');
  }

  /** The action a unit takes when the stage's timer runs out on it: what `whenTimedOut` says, facing left. */
  answerToTimeout(): ActionSelection {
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

  /**
   * The original streets pit the occupant of the player's place against everyone else. That place
   * can briefly hold another unit after a death. A different cast can choose other opponents.
   */
  canStrike(target: Unit): boolean {
    const { player } = this.game.slots;

    return (this.state === player) !== (target.state === player);
  }

  /** The player's place accepts contact even without a reaction, as when collecting a heart. */
  acceptsHit(hit: Hit): boolean {
    if (this.state.actionMode >= Interruption.ByNothing) {
      return false;
    }

    return this.state === this.game.slots.player || this.answerToImpact(hit.impact) !== undefined;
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

  /**
   * Puts the unit somewhere, facing a way. It is seen there at once: what the rules read of a unit
   * until a picture has shown it (`Seen`) is its own place, from the update it comes in.
   */
  appearAt({ x, y, facing }: { x: number; y: number; facing: Facing }): void {
    const { state } = this;

    state.x = x;
    state.y = y;
    state.facing = facing;
    state.seen.facing = facing;
    state.seen.height = y;
    state.seen.projectedX = this.game.geometry.project(state);
  }

  nudge(delta: number): void {
    // A byte, see `Blow.strikerAnchorX`.
    this.state.horizontalDelta = wrapStep(
      this.state.horizontalDelta + (this.state.direction === UnitDirection.Right ? delta : -delta),
    );
    this.state.poseChanged = true;
  }

  /** Turns the unit: each way of turning says which side it chooses (see `Turn`). */
  face(toward: Turn): void {
    turn(this.state, toward);
  }

  /** Test the geometry last shown, even if a unit moved during this update. */
  reaches(target: Unit, hit: Hit): boolean {
    return reaches(this.state.seen, target.state.seen, hit);
  }

  /** Strike the first eligible target in reach. Let it react before changing partners. */
  strike(hit: Hit): boolean {
    for (const target of this.game.units.inUse()) {
      if (target === this || !this.canStrike(target) || !target.acceptsHit(hit)) {
        continue;
      }

      if (this.reaches(target, hit)) {
        target.receiveHit(this, hit);
        this.becomePartnerOf(target.state);
        this.state.holdState = HoldState.Selected;
        this.state.target = target.state;

        return true;
      }
    }

    return false;
  }

  /** Choose a reaction before the new hit and partner replace the previous ones. */
  receiveHit(attacker: Unit, hit: Hit): void {
    this.game.play.onHit(attacker.state, this.state);
    this.whenStruck();
    const { blow } = this.state;

    blow.direction = attacker.state.direction;
    blow.anchorShift = hit.contactAhead;
    blow.strikerAnchorX = wrapPage(attacker.state.x);
    this.requestImpact(hit.impact);
    blow.by = hit;
  }

  /** This unit is now partnered with `other`: its attacker, spawner or last broadcaster, or the player. */
  takePartner(other: Slot): void {
    this.partnership.take(other);
  }

  /** The unit this one threw or struck is now its partner, and knows the action that did it. */
  becomePartnerOf(other: Slot): void {
    const unit = this.game.units.of(other);

    unit.takePartner(this.state);
    unit.control.partnerIdentity = this.control.lastSelection?.identity ?? null;
  }

  /** Tells every other unit in the street something. */
  broadcast(signal: UnitSignal): void {
    for (const listener of this.game.units.inUse()) {
      if (listener !== this && listener.hearsSignals) {
        listener.receiveSignal(this, signal);
      }
    }

    this.state.holdState = HoldState.Active;
  }

  receiveSignal(sender: Unit, signal: UnitSignal): void {
    this.requestSignal(signal);
    this.takePartner(sender.state);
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
    screenEdge.roamFreely(this.state);
  }

  /** Whether the unit, as it was last drawn, stands in the band at the edge of the screen where it leaves. */
  isInExitBand(): boolean {
    return screenEdge.isInExitBand(this.state);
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

  /**
   * Which side the player is struck from. The two positions are compared plainly here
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
      this.game.units.unitOf(partnerOf(this.state))?.control.lastSelection?.identity,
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

  /** What it remembers of its partner. */
  protected readonly partnership = new Partnership(this.state);

  /**
   * For an `initialBehavior` that does not read the start it was given: stops with a message
   * naming the kind and the name, instead of starting as another would.
   */
  protected unknownStart(mode: SpawnBehavior): never {
    throw new RangeError(`The ${this.state.role ?? 'unit'} has no start named '${mode}'`);
  }
}
