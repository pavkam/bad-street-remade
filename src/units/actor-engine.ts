import type { ActorContext } from './context.js';
import { Interruption, type Slot } from './state.js';
import type { ActorFrame, ActorSequence, BehaviorFactory } from './actor.js';
import {
  type ActionSelection,
  type ActorBehavior,
  type ActorControl,
  createActorControl,
  type RequestPolicy,
  type SpawnBehavior,
} from './action.js';
import type { ActorSignal } from '../combat/signal.js';
import type { Impact } from '../combat/impact.js';

export interface ActorServices {
  leaveRoom(actor: Slot): void;
  redrawLives(): void;
}

export interface ActorUpdate {
  readonly kind: 'actor';
  readonly removed: boolean;
}

/**
 * The engine side of an actor: starting, running and replacing its script, and taking the requests
 * that other actors make of it. The roster runs it; a family does not call it (`Actor` adds the
 * hooks a family writes and the verbs its moves use).
 */
export abstract class ActorEngine {
  readonly control: ActorControl = createActorControl();
  protected servicesValue: ActorServices | undefined;
  protected readonly reactions = new Reactions();

  protected readonly script = new ActionScript();

  constructor(
    readonly game: ActorContext,
    readonly state: Slot,
  ) {}

  get removed(): boolean {
    return this.script.removed;
  }

  set removed(removed: boolean) {
    this.script.removed = removed;
  }

  abstract initialBehavior(mode: SpawnBehavior): ActionSelection;

  abstract impactResponse(impact: Impact): ActionSelection | undefined;

  abstract signalResponse(signal: ActorSignal): ActionSelection | undefined;

  /**
   * Sets the running action aside to be resumed; true when it did. `resumeWith` is the selection that
   * sets it aside (a request's): the actor's last selection when it resumes. RULE (the original kept
   * one value, set at the spawn): a set-aside without one, by a reaction, leaves what the last request
   * left, and with none yet the default is the last selection.
   */
  abstract setAsideAction(resumeWith?: ActionSelection): boolean;

  initializeBehavior(mode: SpawnBehavior): void {
    const selection = this.initialBehavior(mode);

    this.control.defaultSelection = selection;
    this.control.lastSelection = selection;
    this.control.next = null;
    this.control.pending = null;
    this.control.dying = false;
    this.control.resumeSelection = null;
    this.state.actionMode = Interruption.ByAnything;
    this.beginBehavior(selection.behavior);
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

  /**
   * What starts when an action ends: the action queued for it, else the default one, not the last (an
   * actor that is not told anything starts over; the last selection only answers what it was doing).
   */
  readSelection(): ActionSelection {
    return this.control.next?.selection ?? this.defaultSelection;
  }

  requestSignal(signal: ActorSignal, policy: Exclude<RequestPolicy, 'none'> = 'interrupt'): void {
    this.control.pending = { selection: this.signalResponse(signal), policy };
  }

  /** Whether a blow of this kind lands on the actor: whether it has a reaction to it. */
  reactsToImpact(impact: Impact): boolean {
    return this.impactResponse(impact) !== undefined;
  }

  requestImpact(impact: Impact): void {
    this.control.pending = { selection: this.impactResponse(impact), policy: 'forced' };
  }
}

/** What an action's script yields: its step has already been performed. */
export enum ActorBeat {
  /** Carry on in the same update. */
  Continue,
  /** Carry on in the next update. */
  Pause,
}

type ActorScriptStatus = 'ready' | 'running' | 'yielded' | 'finished' | 'cancelled';

/**
 * Runs one action's generator a step at a time. A behavior replaces itself from inside its own step
 * (a reaction, `begin`, a resume), so a cancel that arrives while the generator runs is carried out
 * once `next()` returns: returning an executing generator would be reentrant.
 */
export class ActorScript {
  private sequence: ActorSequence | undefined;
  private statusValue: ActorScriptStatus = 'ready';
  private executing = false;

  constructor(private readonly create: BehaviorFactory) {}

  get status(): ActorScriptStatus {
    return this.statusValue;
  }

  /** Runs the script to its next pause. */
  tick(): void {
    if (this.statusValue === 'finished' || this.statusValue === 'cancelled') {
      return;
    }

    this.sequence ??= this.create();
    this.statusValue = 'running';

    for (;;) {
      this.executing = true;
      let next: IteratorResult<ActorBeat, void>;

      try {
        next = this.sequence.next();
      } finally {
        this.executing = false;
      }

      if (this.isCancelled()) {
        this.sequence.return();

        return;
      }

      if (next.done) {
        this.statusValue = 'finished';

        return;
      }

      if (next.value === ActorBeat.Pause) {
        this.statusValue = 'yielded';

        return;
      }
    }
  }

  /** Stops the script, running the clean-up of the step it is at; it never runs again. */
  cancel(): void {
    if (this.isCancelled() || this.statusValue === 'finished') {
      return;
    }

    this.statusValue = 'cancelled';

    if (!this.executing) {
      this.sequence?.return();
    }
  }

  private isCancelled(): boolean {
    return this.statusValue === 'cancelled';
  }
}

/**
 * The passes of a counted stretch of one action: `const barks = this.countedPasses(move.barks);`, then
 * `do { ... } while (barks.another());`. RULE (the original's loop tests after its second pass, so a
 * counted stretch never runs fewer than two passes): fewer than two is an error, not a second pass.
 */
export class PassCount {
  private passesDone = 0;

  constructor(private readonly passes: number) {
    if (!Number.isInteger(passes) || passes < LEAST_PASSES) {
      throw new RangeError(
        `A counted stretch runs at least ${String(LEAST_PASSES)} passes, not ${String(passes)}`,
      );
    }
  }

  /** Called after each pass: whether another follows. */
  another(): boolean {
    this.passesDone++;

    return this.passesDone < this.passes;
  }
}

const LEAST_PASSES = 2;

/** A running action that was set aside: where its script had got to. */
interface SuspendedAction {
  readonly sequence: ActorScript;
  readonly frames: number;
  readonly lastFrame: ActorFrame | null;
}

/** What was set aside: a running action, or just the behavior to start again. */
type SetAside = SuspendedAction | ActorBehavior;

/**
 * The action an actor is running: its behavior as a script, the frames it has presented, the action
 * set aside to resume (a running one, or just the behavior to start again) and the count of passes
 * its counted stretches share. It knows nothing of the actor or of what an action does.
 *
 * Three places run user code that can write back into the script while it is being changed, and the
 * order of the calls here is the original's because of them:
 * - `tick` runs the behavior, which calls verbs that start (`begin`, which cancels the script that is
 *   executing), resume, set aside or count passes;
 * - cancelling (`stop`, `start`, `restore`, `dispose`) runs the behavior's finally blocks, which can
 *   read the actor (so what the actor sets before a cancel, like the last selection on resume, comes first);
 * - a reaction's test (see Reactions) can install, remove or change reactions while it is asked.
 */
export class ActionScript {
  framesPresented = 0;
  /** Whether the action has removed its actor (reset when an action starts). */
  removed = false;
  lastFrame: ActorFrame | null = null;
  /** The behavior a reaction chose this update, which setAside keeps in place of the running one. */
  replacement: ActorBehavior | null = null;

  private sequence: ActorScript | undefined;
  private behavior: ActorBehavior | null = null;
  private suspended: SetAside | null = null;
  private repetition: { remaining: number } | null = null;

  get running(): boolean {
    return this.sequence !== undefined;
  }

  /** A new selection's behavior starts, and starts the shared pass count again. */
  begin(behavior: ActorBehavior): void {
    this.repetition = null;
    this.replace(behavior);
  }

  /** Starts the behavior in place of the running one; a set-aside script that is running goes. */
  replace(behavior: ActorBehavior): void {
    if (
      this.suspended &&
      'sequence' in this.suspended &&
      this.sequence === this.suspended.sequence
    ) {
      this.sequence = undefined;
    }

    this.behavior = behavior;
    this.start();
  }

  start(): void {
    this.stop();
    this.framesPresented = 0;
    this.removed = false;
    this.lastFrame = null;

    if (!this.behavior) {
      throw new Error('Actor has no behavior');
    }

    this.sequence = new ActorScript(this.behavior.create);
  }

  stop(): void {
    this.sequence?.cancel();
    this.sequence = undefined;
  }

  /** Runs the script to its next pause. */
  tick(): void {
    this.sequence?.tick();
  }

  /** A frame was presented. */
  notePresented(frame: ActorFrame): void {
    this.lastFrame = frame;
    this.framesPresented++;
  }

  /** Keeps the action this update is replacing (or, with none, the running one) to resume later. */
  setAside(): void {
    if (this.replacement) {
      this.suspended = this.replacement;
    } else if (this.sequence) {
      this.suspended = {
        sequence: this.sequence,
        frames: this.framesPresented,
        lastFrame: this.lastFrame,
      };
    }
  }

  /** Keeps a behavior to start again when the actor resumes. */
  setAsideBehavior(behavior: ActorBehavior): void {
    this.suspended = behavior;
  }

  /**
   * Takes back the action that was set aside, without running it yet (the actor sets its last selection
   * in between, before the running script is cancelled).
   */
  takeSetAside(): SetAside {
    const suspended = this.suspended;

    if (!suspended) {
      throw new Error('Actor has no suspended action');
    }

    this.suspended = null;

    return suspended;
  }

  /** Goes back to an action taken with takeSetAside: the script where it left off, or a fresh start. */
  restore(suspended: SetAside): void {
    if ('sequence' in suspended) {
      this.stop();
      this.sequence = suspended.sequence;
      this.framesPresented = suspended.frames;
      this.lastFrame = suspended.lastFrame;
    } else {
      this.replace(suspended);
    }
  }

  /** Stops the script and cancels a set-aside one. */
  dispose(): void {
    this.stop();

    if (this.suspended && 'sequence' in this.suspended) {
      this.suspended.sequence.cancel();
    }

    this.suspended = null;
  }

  /**
   * Whether another pass of a counted stretch follows, after `passes` passes in all. The count is one
   * per actor, carried from stretch to stretch, and only a new selection (begin) starts it again: a
   * reaction that replaces the action in the middle of a count does not, so the next stretch carries
   * on with what is left. The original does the same, and the shipped moves depend on it: the
   * granny's patrol laps are used up by the shakes, hovers and turns inside its reward check; the
   * gorilla's throws leave their count to its retreat walks; the scalper's player encounter, which a
   * reaction starts, finishes the walks its patrol had begun.
   *
   * A stretch that an interruption can set aside and take up again also needs it, because the
   * interrupting selection starts the count again and the resumed stretch then counts from its start
   * (more passes than it had left): the mafioso's strikes and retreat walks, which the player's jump
   * sets aside (`briefInterruption`, which resumes). A count local to the stretch would carry on where
   * it was. The trace over the tapes found none of these stretches taken up again, so it missed
   * it; the pins that play it do (actor lifecycle street 4 entry 0 seed 5 and the two-player
   * alternation digest).
   * A stretch that starts fresh and that nothing takes up again counts with `countedPasses`.
   */
  carriedCountLeft(passes: number): boolean {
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
}

/**
 * When a reaction is looked at. Both are asked between two steps, when the hold of the step shown has run
 * out: `always` whatever the action allows, until a new action begins; `interruptible` unless nothing may
 * interrupt the action.
 */
export type ReactionPhase = 'always' | 'interruptible';

/** A reaction that fired: what replaces the action, and whether the action it interrupts is kept. */
interface FiredReaction {
  readonly respond: ActorBehavior;
  /** Keep the action it interrupts, to resume it later (setAsideAction), before replacing it. */
  readonly setAside: boolean;
}

interface Reaction {
  readonly test: () => boolean;
  readonly respond: ActorBehavior;
  readonly setAside: boolean;
}

/**
 * The reactions an actor has installed: one per phase. Between two steps a reaction whose test holds
 * fires once and is removed.
 */
class Reactions {
  private readonly installed: Record<ReactionPhase, Reaction | null> = {
    always: null,
    interruptible: null,
  };

  install(
    phase: ReactionPhase,
    test: () => boolean,
    respond: ActorBehavior,
    setAside: boolean,
  ): void {
    this.installed[phase] = { test, respond, setAside };
  }

  remove(phase: ReactionPhase): void {
    this.installed[phase] = null;
  }

  removeAll(): void {
    this.installed.always = null;
    this.installed.interruptible = null;
  }

  /** Asks the phase's reaction; when its test holds it is removed and returned. */
  fire(phase: ReactionPhase): FiredReaction | null {
    const reaction = this.installed[phase];

    if (!reaction?.test()) {
      return null;
    }

    this.installed[phase] = null;

    return reaction;
  }
}
