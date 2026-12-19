import { project, spritePlacement } from './geometry.js';
import type { UnitContext, UnitServices, UnitUpdate } from './index.js';
import type { Hit } from './hit.js';
import { HoldState } from './hold.js';
import { reaches } from './reach.js';
import { requiredNamed, validateObject } from '../utils.js';
import { groundRowOf, isSize, type SizeRequest, UnitSize } from './unit-size.js';
import { inExitBand, toFractions, wrapPage, wrapStep } from '../geometry.js';
import { heldStanding, heldWidth, Interruption, partnerOf, type UnitState } from './state.js';
import { Facing, MotionFrames, turn, type Turn, UnitDirection } from './facing.js';
import {
  type ActionIdentity,
  type ActionPolicy,
  type ActionSelection,
  NO_ORDER,
  type RequestPolicy,
  sameIdentity,
  SpawnBehavior,
  type Starts,
  type UnitBehavior,
  type UnitControl,
  unitControl,
} from './action.js';
import type { UnitSignal } from './signal.js';
import type { Impact } from './impact.js';
import type { Track } from '../audio/index.js';
import { refreshAction } from './action-cycle.js';
import { step, type UnitFrame } from './shared/frames.js';
import { actionScript, type ActionScript } from './action-script.js';
import { type BehaviorFactory, UnitBeat, type UnitSequence } from './unit-script.js';
import { type ReactionPhase, type Reactions, reactions } from './reactions.js';
import type { UnitDefinition } from './cast.js';
import { roamFreely } from './movement.js';

/** A family supplies a factory for each kind it declares. */
export type UnitFactory = ((game: UnitContext, state: UnitState) => Unit) & {
  readonly fighter?: boolean;
};
const LEAST_PASSES = 2;

interface PassCount {
  another(): boolean;
}

/** A live unit keeps its own control, running action, partner and reaction slots. */
export interface Unit {
  readonly definition: UnitDefinition;
  readonly game: UnitContext;
  readonly state: UnitState;
  readonly control: UnitControl;
  readonly script: ActionScript;
  readonly reactions: Reactions;
  /** Place the current picture using this unit's dimensions and pose history. */
  sprite(): ReturnType<typeof spritePlacement>;
  starts: Starts;
  begin?: () => UnitSequence;
  /** Finish an active animation tick, after applying the selected action. */
  afterAnimation?(): void;
  partnerWidth(): number;
  removed: boolean;
  setAsideAction(resumeWith?: ActionSelection): boolean;
  initializeBehavior(mode: SpawnBehavior): void;
  beginBehavior(behavior: UnitBehavior): void;
  beforeFrame(services: UnitServices): void;
  advance(services: UnitServices): UnitUpdate;
  readonly services: UnitServices;
  dispose(): void;
  readonly defaultSelection: ActionSelection;
  readSelection(): ActionSelection;
  requestSignal(signal: UnitSignal, policy?: Exclude<RequestPolicy, 'none'>): void;
  requestImpact(impact: Impact): void;
  initialBehavior(mode: SpawnBehavior): ActionSelection;
  answerToImpact: (impact: Impact) => ActionSelection | undefined;
  answerToSignal: (signal: UnitSignal) => ActionSelection | undefined;
  answerToDeath(): ActionSelection;
  answerToTimeout(): ActionSelection;
  whenDead(): UnitSequence;
  whenTimedOut(): UnitSequence;
  readonly hearsSignals: boolean;
  canStrike(target: Unit): boolean;
  acceptsHit(hit: Hit): boolean;
  whenStruck(): void;
  presentFrame(frame: UnitFrame): UnitBeat;
  presentFrames(frames: readonly UnitFrame[]): UnitSequence;
  appearAt(options: { x: number; y: number; facing: Facing }): void;
  nudge(delta: number): void;
  face(toward: Turn): void;
  reaches(target: Unit, hit: Hit): boolean;
  strike(hit: Hit): boolean;
  receiveHit(attacker: Unit, hit: Hit): void;
  takePartner: (other: UnitState) => void;
  becomePartnerOf(other: Unit): void;
  broadcast(signal: UnitSignal): void;
  receiveSignal(sender: Unit, signal: UnitSignal): void;
  sound(sound: Track, priority: number, reason: string): void;
  award(points: number): void;
  changeSize(size: SizeRequest | 'previous'): boolean;
  select(
    behavior: BehaviorFactory,
    identity: string | ActionIdentity,
    policy?: ActionPolicy,
  ): ActionSelection;
  react(
    phase: ReactionPhase,
    test: () => boolean,
    respond: UnitBehavior,
    options?: { readonly setAside?: boolean },
  ): void;
  leaveAtScreenEdge(exit?: BehaviorFactory): void;
  roamFreely(): void;
  isInExitBand(): boolean;
  restoreAssetAndRefresh(): UnitSequence;
  vanish(): UnitSequence;
  setInterruption(interruption: Interruption): void;
  countedPasses(passes: number): PassCount;
  carriedCountLeft(passes: number): boolean;
  setPlayerAttackerHeading(): void;
  partnerCommandMatches(): boolean;
  refresh(): UnitBeat;
  remove(): UnitBeat;
  unknownStart(mode: SpawnBehavior): never;
}

/** Start a unit with the shared behavior that individual families can specialize. */
export function baseUnit(game: UnitContext, state: UnitState): Unit {
  validateObject(game, 'game');
  validateObject(state, 'state');

  let definition: UnitDefinition | undefined;
  let currentServices: UnitServices | undefined;
  let lastPartnerWidth = 0;
  const actor: Unit = {
    game,
    state,
    get definition() {
      const { role } = state;

      if (role === undefined) {
        throw new Error('A freed state has no unit definition');
      }

      return (definition ??= requiredNamed(game.kinds, role));
    },
    control: unitControl(),
    sprite() {
      return spritePlacement(state);
    },
    script: actionScript(),
    reactions: reactions(),
    starts: {},
    /** Keep the last width when the partner leaves during a linked action. */
    partnerWidth(): number {
      const partner = partnerOf(state);

      if (partner.standing !== undefined) {
        lastPartnerWidth = heldWidth(partner);
      }

      return lastPartnerWidth;
    },

    get removed(): boolean {
      return actor.script.removed;
    },

    set removed(removed: boolean) {
      actor.script.removed = removed;
    },

    /**
     * Sets the running action aside to be resumed; true when it did. `resumeWith` is the selection that
     * sets it aside (a request's): the unit's last selection when it resumes. RULE (one value,
     * set at the spawn): a set-aside without one, by a reaction, leaves what the last request
     * left, and with none yet the default is the last selection.
     */
    setAsideAction(resumeWith?: ActionSelection): boolean {
      if (resumeWith) {
        actor.control.resumeSelection = resumeWith;
      }

      actor.script.setAside();

      return true;
    },

    initializeBehavior(mode: SpawnBehavior): void {
      const selection = actor.initialBehavior(mode);

      actor.control.defaultSelection = selection;
      actor.control.lastSelection = selection;
      actor.control.next = null;
      actor.control.pending = null;
      actor.control.dying = false;
      actor.control.resumeSelection = null;
      actor.state.actionMode = Interruption.ByAnything;
      actor.beginBehavior(selection.behavior);
    },

    beginBehavior(behavior: UnitBehavior): void {
      actor.reactions.remove('always');
      actor.script.begin(behavior);
    },

    beforeFrame(services: UnitServices): void {
      currentServices = services;
      actor.script.replacement = null;
      const always = actor.reactions.fire('always');

      if (always) {
        if (always.setAside) {
          actor.setAsideAction();
        }

        actor.script.replacement = always.respond;
      }

      const interruptible =
        actor.state.actionMode < Interruption.ByNothing
          ? actor.reactions.fire('interruptible')
          : null;

      if (interruptible) {
        if (interruptible.setAside) {
          actor.setAsideAction();
        }

        actor.script.replacement = interruptible.respond;
      }

      if (actor.script.replacement) {
        actor.script.replace(actor.script.replacement);
      }
    },

    advance(services: UnitServices): UnitUpdate {
      if (!actor.script.running) {
        throw new Error('Unit has no active animation');
      }

      currentServices = services;
      actor.script.tick();

      return { kind: 'unit', removed: actor.removed };
    },

    get services(): UnitServices {
      if (!currentServices) {
        throw new Error('Unit is outside a simulation update');
      }

      return currentServices;
    },

    dispose(): void {
      actor.script.dispose();
      actor.reactions.removeAll();
    },

    get defaultSelection(): ActionSelection {
      const selection = actor.control.defaultSelection;

      if (!selection) {
        throw new Error('Unit has no default behavior');
      }

      return selection;
    },

    /**
     * What starts when an action ends: the action queued for it, else the default one, not the last (an
     * unit that is not told anything starts over; the last selection only answers what it was doing).
     */
    readSelection(): ActionSelection {
      return actor.control.next?.selection ?? actor.defaultSelection;
    },

    requestSignal(signal: UnitSignal, policy: Exclude<RequestPolicy, 'none'> = 'interrupt'): void {
      actor.control.pending = { selection: actor.answerToSignal(signal), policy };
    },

    requestImpact(impact: Impact): void {
      actor.control.pending = { selection: actor.answerToImpact(impact), policy: 'forced' };
    },

    // ---- The hooks a family writes
    /** Selects the start `mode` names; a name the unit does not list stops (`unknownStart`). */
    initialBehavior(mode: SpawnBehavior): ActionSelection {
      const begin = actor.begin;
      const start = Object.hasOwn(actor.starts, mode)
        ? actor.starts[mode]
        : mode === SpawnBehavior.Default
          ? begin
          : undefined;

      if (start === undefined) {
        return actor.unknownStart(mode);
      }

      const { play, policy } =
        typeof start === 'function' ? { play: start, policy: undefined } : start;

      return actor.select(play, `spawn:${mode}`, policy);
    },

    /** The action that answers a blow of this kind; none (the default) when the unit does not react to it. */
    answerToImpact(_impact: Impact): ActionSelection | undefined {
      return undefined;
    },

    /** The action that answers a signal; none (the default) when the unit does not react to it. */
    answerToSignal(_signal: UnitSignal): ActionSelection | undefined {
      return undefined;
    },

    /** The action a unit takes when its stamina is gone: what `whenDead` says. */
    answerToDeath(): ActionSelection {
      return actor.select(() => actor.whenDead(), 'death');
    },

    /** The action a unit takes when the stage's timer runs out on it: what `whenTimedOut` says, facing left. */
    answerToTimeout(): ActionSelection {
      return actor.select(() => actor.whenTimedOut(), 'timeout', { facingOnRefresh: Facing.Left });
    },

    /** What a unit does when its stamina is gone; an enemy overrides it. Lands and carries on. */
    *whenDead(): UnitSequence {
      yield* actor.restoreAssetAndRefresh();
    },

    /** What a unit does when the stage's timer runs out on it; an enemy overrides it. Lands and carries on. */
    *whenTimedOut(): UnitSequence {
      yield* actor.restoreAssetAndRefresh();
    },

    /** Whether it hears what others broadcast. A thrown thing, a heart and a bomb do not. */
    get hearsSignals(): boolean {
      return !isSize(actor.state.standing, UnitSize.Prop);
    },

    /**
     * The original streets pit the occupant of the player's place against everyone else. That place
     * can briefly hold another unit after a death. A different cast can choose other opponents.
     */
    canStrike(target: Unit): boolean {
      const { player } = actor.game.units;

      return (actor.state === player) !== (target.state === player);
    },

    /** The player's place accepts contact even without a reaction, as when collecting a heart. */
    acceptsHit(hit: Hit): boolean {
      if (actor.state.actionMode >= Interruption.ByNothing) {
        return false;
      }

      return (
        actor.state === actor.game.units.player || actor.answerToImpact(hit.impact) !== undefined
      );
    },

    /** A blow has reached this unit, which it has yet to react to. */
    whenStruck(): void {
      // Most units only react.
    },

    // ---- The verbs its moves use -------------------------------------------------------------------

    presentFrame(frame: UnitFrame): UnitBeat {
      if (frame.motion === 'stop') {
        actor.state.motion.framesLeft = undefined;
      } else if (frame.motion !== 'preserve') {
        actor.state.motion.speed = toFractions(frame.motion.speed) * actor.state.direction;
        actor.state.motion.framesLeft = MotionFrames.Continuous;
      }

      const { role } = actor.state;

      if (role === undefined) {
        throw new Error('A freed state presents no frame');
      }

      const pose = actor.definition.pose(frame.pose);

      if (actor.state.selectedPose !== pose) {
        actor.state.selectedPose = pose;
        actor.state.poseChanged = true;
      }

      actor.state.shownFrame.framesLeft = frame.hold;
      actor.state.shownFrame.justStarted = true;

      if (frame.verticalStep === 'ground') {
        actor.state.y = groundRowOf(heldStanding(state));
      } else {
        actor.state.y = wrapPage(actor.state.y + frame.verticalStep);
      }

      actor.script.notePresented(frame);

      return UnitBeat.Pause;
    },

    /** Presents each frame in turn, pausing after every one. */
    *presentFrames(frames: readonly UnitFrame[]): UnitSequence {
      for (const frame of frames) {
        yield actor.presentFrame(frame);
      }
    },

    /**
     * Puts the unit somewhere, facing a way. It is seen there at once: what the rules read of a unit
     * until a picture has shown it (`Seen`) is its own place, from the update it comes in.
     */
    appearAt({ x, y, facing }: { x: number; y: number; facing: Facing }): void {
      const { state } = actor;

      state.x = x;
      state.y = y;
      state.facing = facing;
      state.seen.facing = facing;
      state.seen.height = y;
      state.seen.projectedX = project(state);
    },

    nudge(delta: number): void {
      // A byte, see `Blow.strikerAnchorX`.
      actor.state.horizontalDelta = wrapStep(
        actor.state.horizontalDelta +
          (actor.state.direction === UnitDirection.Right ? delta : -delta),
      );
      actor.state.poseChanged = true;
    },

    /** Turns the unit: each way of turning says which side it chooses (see `Turn`). */
    face(toward: Turn): void {
      turn(actor.state, toward);
    },

    /** Test the geometry last shown, even if a unit moved during this update. */
    reaches(target: Unit, hit: Hit): boolean {
      return reaches(actor.state.seen, target.state.seen, hit);
    },

    /** Strike the first eligible target in reach. Let it react before changing partners. */
    strike(hit: Hit): boolean {
      for (const target of actor.game.units.inPlay()) {
        if (target === actor || !actor.canStrike(target) || !target.acceptsHit(hit)) {
          continue;
        }

        if (actor.reaches(target, hit)) {
          target.receiveHit(actor, hit);
          actor.becomePartnerOf(target);
          actor.state.holdState = HoldState.Selected;
          actor.state.target = target.state;

          return true;
        }
      }

      return false;
    },

    /** Choose a reaction before the new hit and partner replace the previous ones. */
    receiveHit(attacker: Unit, hit: Hit): void {
      actor.game.play.onHit(attacker.state, actor.state);
      actor.whenStruck();
      const { blow } = actor.state;

      blow.direction = attacker.state.direction;
      blow.anchorShift = hit.contactAhead;
      blow.strikerAnchorX = wrapPage(attacker.state.x);
      actor.requestImpact(hit.impact);
      blow.by = hit;
    },

    /** This unit is now partnered with `other`: its attacker, spawner or last broadcaster, or the player. */
    takePartner(other: UnitState): void {
      actor.state.partner = other;
      actor.partnerWidth();
    },

    /** The unit this one threw or struck is now its partner, and knows the action that did it. */
    becomePartnerOf(other: Unit): void {
      other.takePartner(actor.state);
      other.control.partnerIdentity = actor.control.lastSelection?.identity ?? null;
    },

    /** Tells every other unit in the street something. */
    broadcast(signal: UnitSignal): void {
      for (const listener of actor.game.units.inPlay()) {
        if (listener !== actor && listener.hearsSignals) {
          listener.receiveSignal(actor, signal);
        }
      }

      actor.state.holdState = HoldState.Active;
    },

    receiveSignal(sender: Unit, signal: UnitSignal): void {
      actor.requestSignal(signal);
      actor.takePartner(sender.state);
    },

    /**
     * Asks for a sound. It is heard only over one of a lower priority (`SoundPriority`), so one already playing
     * is not restarted. The reason says why, to whoever looks into what plays.
     */
    sound(sound: Track, priority: number, reason: string): void {
      actor.game.audio.play(sound, priority, reason);
    },

    award(points: number): void {
      if (actor.game.play.award(points)) {
        actor.services.redrawLives();
      }
    },

    /**
     * Takes another size, or goes back to the size and place held before the last change
     * (`'previous'`: the place it stood in is tried first).
     */
    changeSize(size: SizeRequest | 'previous'): boolean {
      const { previousStanding } = actor.state;

      return actor.game.spawner.changeSize(
        actor.state,
        size === 'previous'
          ? previousStanding && { size: previousStanding.size, prefer: previousStanding.place }
          : size,
      );
    },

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
    },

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
      actor.reactions.install(phase, test, respond, setAside);
    },

    /**
     * The reaction that runs `exit` once the unit is in the band at the edge of the screen; unless told
     * otherwise, the unit is gone there.
     */
    leaveAtScreenEdge(exit: BehaviorFactory = () => actor.vanish()): void {
      // The write is the rule, not the test: the unit that waits for the edge is not held inside the
      // field, and it is made so on every update because a knockback in between holds it again.
      actor.react(
        'always',
        () => {
          actor.roamFreely();

          return actor.isInExitBand();
        },
        { create: exit },
      );
    },

    /** Lets the unit go beyond the edges of the field (nothing keeps it inside). */
    roamFreely(): void {
      roamFreely(actor.state);
    },

    /** Whether the unit, as it was last drawn, stands in the band at the edge of the screen where it leaves. */
    isInExitBand(): boolean {
      return inExitBand(actor.state.seen.projectedX);
    },

    /** Lands, gives back the borrowed size and refreshes: the recovery of a unit that cannot be hit this way. */
    *restoreAssetAndRefresh(): UnitSequence {
      yield actor.presentFrame(step('stance', { ground: true, stop: true }));
      actor.changeSize('previous');
      yield actor.refresh();
    },

    /** The whole of an action that ends the unit: it is gone at once. */
    *vanish(): UnitSequence {
      yield actor.remove();
    },

    /**
     * Says, from this point of the action on, what may interrupt it. An action says it itself: it
     * begins broken by anything, and a script that is not (a blow's reaction, a thrown blade) says so
     * in its first line; one whose answer changes in the middle says it again there.
     */
    setInterruption(interruption: Interruption): void {
      actor.state.actionMode = interruption;
    },

    /** The passes of a counted stretch that belongs to one place in one action (see PassCount). */
    countedPasses(passes: number): PassCount {
      if (!Number.isInteger(passes) || passes < LEAST_PASSES) {
        throw new RangeError(
          `A counted stretch runs at least ${String(LEAST_PASSES)} passes, not ${String(passes)}`,
        );
      }

      let completed = 0;

      return {
        another() {
          completed++;

          return completed < passes;
        },
      };
    },

    /** Whether another pass of a counted stretch follows, after `passes` passes in all (see ActionScript). */
    carriedCountLeft(passes: number): boolean {
      return actor.script.carriedCountLeft(passes);
    },

    /**
     * Which side the player is struck from. The two positions are compared plainly here
     * and from the split for the facing (`isLeftOf`), so the two rules
     * differ when one of the two stands in the off-screen stretch, on either side of the split
     * (`OFFSCREEN_SPLIT_X`). Both stay as they are; `tests/side-rules.test.mjs` pins the case.
     */
    setPlayerAttackerHeading(): void {
      const { player } = actor.game.units;

      player.blow.direction =
        actor.state.seen.projectedX < player.seen.projectedX
          ? UnitDirection.Right
          : UnitDirection.Left;
    },

    /** Whether the partner is still doing the action this one was partnered with (nobody asking for anything counts as none). */
    partnerCommandMatches(): boolean {
      return sameIdentity(
        actor.control.partnerIdentity ?? NO_ORDER,
        actor.game.units.unitOf(partnerOf(actor.state))?.control.lastSelection?.identity,
      );
    },

    /** Ends the update's action and starts the next one: the selection, or the player's input. */
    refresh(): UnitBeat {
      actor.removed = refreshAction(actor, actor.services).removed;

      return UnitBeat.Pause;
    },

    remove(): UnitBeat {
      actor.game.units.leave(actor.state);
      actor.removed = true;

      return UnitBeat.Continue;
    },

    // ---- For the family checks
    /**
     * For an `initialBehavior` that does not read the start it was given: stops with a message
     * naming the kind and the name, instead of starting as another would.
     */
    unknownStart(mode: SpawnBehavior): never {
      throw new RangeError(`The ${actor.state.role ?? 'unit'} has no start named '${mode}'`);
    },
  };

  return actor;
}
