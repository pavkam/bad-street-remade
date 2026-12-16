import type { ActorContext } from './context.js';
import type { Entity } from '../entities/pool.js';
import { ActionScript } from './action-script.js';
import { Reactions } from './reactions.js';
import type { ControlSource } from '../input/controls.js';
import {
  type ActionSelection,
  type ActorBehavior,
  type ActorControl,
  type ActorSignal,
  createActorControl,
  type Impact,
  Interruption,
  type RequestPolicy,
  type SpawnBehavior,
} from './action.js';
import type { KnownNames } from './names.js';

export interface ActorServices {
  leaveRoom(actor: Entity): void;
  readonly controls: ControlSource;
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
    readonly slot: number,
    readonly state: Entity,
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

  /**
   * Stops with a message naming the kind and the name when `name` is neither shipped nor declared
   * by a family (`FamilyNames`): the types accept any string, so this is where a misspelling shows.
   */
  protected requireKnown(group: keyof KnownNames, name: string): void {
    if (!this.game.names[group].has(name)) {
      throw new RangeError(
        `The ${this.state.role ?? 'actor'} was given the ${group.slice(0, -1)} '${name}', which is not a shipped one and which no family declares in names.${group}`,
      );
    }
  }

  initializeBehavior(mode: SpawnBehavior): void {
    this.requireKnown('behaviors', mode);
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
}
