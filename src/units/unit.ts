import { simulationSteps, STEP_MS } from '../timing.js';
import { project, spritePlacement, turnOnTheSpot } from './geometry.js';
import type { UnitContext, UnitDefinition } from './index.js';
import type { Hit, StrikeOrigin } from './hit.js';
import { validateObject } from '../utils.js';
import { groundRowOf, isSize, type SizeRequest, UnitSize } from './unit-size.js';
import { inExitBand, toFractions, wrapPage, wrapStep } from '../geometry.js';
import { heldStanding, heldWidth, Interruption, partnerOf, type UnitState } from './state.js';
import { Facing, headingOf, MotionFrames, turn, type Turn, UnitDirection } from './facing.js';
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
import type { Pose } from './shared/pose-sheet.js';
import { UnitSignal } from './signal.js';
import { type Impact, takesHold } from './impact.js';
import type { Cue } from '../audio/index.js';
import { refreshAction } from './action-cycle.js';
import { step, type UnitFrame } from './shared/frames.js';
import { actionScript, type ActionScript } from './action-script.js';
import { type BehaviorFactory, UnitBeat, type UnitSequence } from './unit-script.js';
import { type Reaction, type ReactionPhase, type Reactions, reactions } from './reactions.js';
import { roamFreely } from './movement.js';

/** A family supplies a factory for each kind it declares. */
export type UnitFactory = ((game: UnitContext, state: UnitState) => Unit) & {
  readonly fighter?: boolean;
};
const LEAST_PASSES = 2;

type Launch = Parameters<UnitContext['play']['launch']>[1];

interface PassCount {
  another(): boolean;
}

/** A live unit keeps its own control, running action, partner and reaction choices. */
export interface Unit {
  readonly definition: UnitDefinition;
  readonly game: UnitContext;
  readonly state: UnitState;
  readonly control: UnitControl;
  readonly script: ActionScript;
  readonly reactions: Reactions;
  /** Place the current picture, or that of another pose, using this unit's dimensions and pose history. */
  sprite(pose?: Pose): ReturnType<typeof spritePlacement>;
  /** A held weapon scrolls with the street. Returning false ends the attack and frees the prop space. */
  weapon?: { x: number; advance(): boolean } | undefined;
  starts: Starts;
  begin?: () => UnitSequence;
  /** Finish an active animation tick, after applying the selected action. */
  afterAnimation?(): void;
  partnerWidth(): number;
  removed: boolean;
  setAsideAction(resumeWith?: ActionSelection): boolean;
  initializeBehavior(mode: SpawnBehavior): void;
  beginBehavior(behavior: UnitBehavior): void;
  beforeFrame(): void;
  advance(): void;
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
  /** A listener can ignore broadcasts based on both the event and the sender. */
  hearsSignal(signal: UnitSignal, sender: Unit): boolean;
  /** The attacker chooses its potential opponents for this move. */
  canStrike(target: Unit, hit: Hit): boolean;
  /** Each opponent chooses which incoming contacts it accepts. */
  acceptsHit(hit: Hit, attacker: Unit): boolean;
  /** Whether a move that needs its head (`Hit.atHead`) cannot get there. */
  isHeadOutOfReach(): boolean;
  /** A move that needed its head reached it and fell short. Nothing has happened to it. */
  whenHeadMissed(attacker: Unit): void;
  whenStruck(): void;
  /** A grab succeeded. The holder is still at the point of contact. */
  whenGrabbed(holder: Unit): void;
  /** What is drawn for the pose the rules show, where only the eye should notice a difference. */
  drawnPose(shown: Pose | undefined): Pose | undefined;
  /** Request a projectile or effect from the playfield. */
  launch(move: Launch): boolean;
  presentFrame(frame: UnitFrame): UnitBeat;
  presentFrames(frames: readonly UnitFrame[]): UnitSequence;
  appearAt(options: { x: number; y: number; facing: Facing }): void;
  nudge(delta: number): void;
  face(toward: Turn): void;
  /** Turns without moving the origin, for the to and fro of a swing. */
  turnOnTheSpot(toward: Turn): void;
  strike(hit: Hit, origin?: StrikeOrigin): boolean;
  receiveHit(attacker: Unit, hit: Hit, origin?: StrikeOrigin): void;
  takePartner: (other: UnitState) => void;
  becomePartnerOf(other: Unit): void;
  broadcast(signal: UnitSignal): void;
  receiveSignal(sender: Unit, signal: UnitSignal): void;
  sound(sound: Cue, reason: string): void;
  award(points: number): void;
  changeSize(size: SizeRequest | 'previous'): boolean;
  select(
    behavior: BehaviorFactory,
    identity: string | ActionIdentity,
    policy?: ActionPolicy,
  ): ActionSelection;
  /** Install a one-shot decision. Check choices in order and run the first that matches. */
  /** Check alternatives in order at the next pose boundary. The first match consumes the list. */
  react(phase: ReactionPhase, ...choices: [Reaction, ...Reaction[]]): void;
  /** Stop waiting for the current phase's conditions. */
  stopReaction(phase: ReactionPhase): void;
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

  let lastPartnerWidth = 0;
  const eventRules = reactions();
  const actor: Unit = {
    game,
    state,
    definition: game.definition,
    control: unitControl(),
    sprite(pose) {
      return spritePlacement(state, 0, pose);
    },
    script: actionScript(),
    reactions: eventRules,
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

    beforeFrame(): void {
      actor.script.replacement = null;

      for (const phase of ['always', 'interruptible'] as const) {
        if (phase === 'interruptible' && actor.state.actionMode >= Interruption.ByNothing) {
          break;
        }

        const response = actor.reactions.fire(phase);

        if (response) {
          if (response.setAside) {
            actor.setAsideAction();
          }

          actor.script.replacement = { create: response.play };
        }
      }

      if (actor.script.replacement) {
        actor.script.replace(actor.script.replacement);
      }
    },

    advance(): void {
      if (!actor.script.running) {
        throw new Error('Unit has no active animation');
      }

      actor.script.tick();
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
      actor.control.pending = {
        selection: actor.answerToSignal(signal),
        policy,
        ...(signal === UnitSignal.Blast && { struck: 'loose' }),
      };
    },

    requestImpact(impact: Impact): void {
      actor.control.pending = {
        selection: actor.answerToImpact(impact),
        policy: 'forced',
        struck: actor.state !== game.play.player && takesHold(impact) ? 'held' : 'loose',
      };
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
    hearsSignal(): boolean {
      return !isSize(actor.state.standing, UnitSize.Prop);
    },

    /**
     * The original streets pit the occupant of the player's place against everyone else. That place
     * can briefly hold another unit after a death. A different cast can choose other opponents.
     */
    canStrike(target: Unit): boolean {
      const { player } = actor.game.play;

      return (actor.state === player) !== (target.state === player);
    },

    /** The player's place accepts contact even without a reaction, as when collecting a heart. */
    acceptsHit(hit: Hit): boolean {
      if (actor.state.actionMode >= Interruption.ByNothing) {
        return false;
      }

      return (
        actor.state === actor.game.play.player || actor.answerToImpact(hit.impact) !== undefined
      );
    },

    isHeadOutOfReach(): boolean {
      return false;
    },

    whenHeadMissed(): void {
      // Most units have a head within reach.
    },

    /** A blow has reached this unit, which it has yet to react to. */
    whenStruck(): void {
      // Most units only react.
    },

    whenGrabbed(): void {
      // Most units need only their reaction to the impact.
    },

    drawnPose(shown: Pose | undefined): Pose | undefined {
      return shown;
    },

    // ---- The verbs its moves use -------------------------------------------------------------------

    presentFrame(frame: UnitFrame): UnitBeat {
      const { role } = actor.state;

      if (role === undefined) {
        throw new Error('A freed state presents no frame');
      }

      const pose = actor.definition.pose(frame.pose);

      if (actor.state.selectedPose !== pose) {
        actor.state.selectedPose = pose;
        actor.state.poseChanged = true;
      }

      // Resolve authored time only at the boundary where collisions and movement are ordered.
      if (frame.stop) {
        actor.state.motion.framesLeft = undefined;
      } else if (frame.unitsPerSecond !== undefined) {
        const distance = (frame.unitsPerSecond * STEP_MS) / 1000;

        actor.state.motion.speed = toFractions(distance) * actor.state.direction;
        actor.state.motion.framesLeft = MotionFrames.Continuous;
      }

      actor.state.shownFrame.framesLeft =
        frame.milliseconds === undefined ? 1 : simulationSteps(frame.milliseconds);
      actor.state.shownFrame.justStarted = true;

      if (frame.ground) {
        actor.state.y = groundRowOf(heldStanding(state));
      } else {
        actor.state.y = wrapPage(actor.state.y - (frame.shift ?? 0));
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

    turnOnTheSpot(toward: Turn): void {
      turnOnTheSpot(actor.state, toward);
    },

    /** Puts a linked thing into play beside it: a purse, a ball. False when it could not. */
    launch(move: Launch): boolean {
      return game.play.launch(actor, move);
    },

    /** Ask the playfield to deliver this move to eligible targets in reach. */
    strike(hit: Hit, origin?: StrikeOrigin): boolean {
      return game.play.strike(actor, hit, origin);
    },

    /** Choose a reaction before the new hit and partner replace the previous ones. */
    receiveHit(attacker: Unit, hit: Hit, origin?: StrikeOrigin): void {
      actor.whenStruck();
      const { blow } = actor.state;

      blow.direction = origin ? headingOf(origin.facing) : attacker.state.direction;
      blow.anchorShift = hit.contactAhead;
      blow.strikerAnchorX = wrapPage(origin?.x ?? attacker.state.x);
      actor.requestImpact(hit.impact);
      blow.by = hit;
    },

    /** This unit is now partnered with `other`: its attacker, thrower or last broadcaster, or the player. */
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
      game.play.broadcast(actor, signal);
    },

    receiveSignal(sender: Unit, signal: UnitSignal): void {
      actor.requestSignal(signal);
      actor.takePartner(sender.state);
    },

    /**
     * Plays a sound over the music and every other sound. Asking again for a cue that is still sounding
     * adds another strike beside it. The reason says why, to whoever looks into what plays.
     */
    sound(sound: Cue, reason: string): void {
      actor.game.audio.play(sound, reason);
    },

    award(points: number): void {
      actor.game.play.award(points);
    },

    /**
     * Takes another size, or goes back to the size and place held before the last change
     * (`'previous'`: the place it stood in is tried first).
     */
    changeSize(size: SizeRequest | 'previous'): boolean {
      return game.play.changeSize(state, size);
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

    react: eventRules.install,
    stopReaction: eventRules.remove,

    /**
     * The reaction that runs `exit` once the unit is in the band at the edge of the screen; unless told
     * otherwise, the unit is gone there.
     */
    leaveAtScreenEdge(exit: BehaviorFactory = () => actor.vanish()): void {
      // The write is the rule, not the test: the unit that waits for the edge is not held inside the
      // field, and it is made so on every update because a knockback in between holds it again.
      actor.react('always', {
        when: () => {
          actor.roamFreely();

          return actor.isInExitBand();
        },
        play: exit,
      });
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
     * begins broken by anything, and a script that is not (a blow's reaction, a thrown object) says so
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
      const { player } = actor.game.play;

      player.blow.direction =
        actor.state.seen.projectedX < player.seen.projectedX
          ? UnitDirection.Right
          : UnitDirection.Left;
    },

    /** Whether the partner is still doing the action this one was partnered with (nobody asking for anything counts as none). */
    partnerCommandMatches(): boolean {
      return sameIdentity(
        actor.control.partnerIdentity ?? NO_ORDER,
        actor.game.play.unitOf(partnerOf(actor.state))?.control.lastSelection?.identity,
      );
    },

    /** Ends the update's action and starts the next one: the selection, or the player's input. */
    refresh(): UnitBeat {
      refreshAction(actor);

      return UnitBeat.Pause;
    },

    remove(): UnitBeat {
      actor.game.play.leave(actor.state);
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
