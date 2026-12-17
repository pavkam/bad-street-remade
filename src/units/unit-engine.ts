import type { UnitContext } from './index.js';
import { Interruption, type Slot } from './state.js';
import { ActionScript } from './action-script.js';
import { Reactions } from './reactions.js';
import {
  type ActionSelection,
  createUnitControl,
  type RequestPolicy,
  type SpawnBehavior,
  type UnitBehavior,
  type UnitControl,
} from './action.js';
import type { UnitSignal } from '../combat/signal.js';
import type { Impact } from '../combat/impact.js';

export interface UnitServices {
  leaveRoom(unit: Slot): void;
  redrawLives(): void;
}

export interface UnitUpdate {
  readonly kind: 'unit';
  readonly removed: boolean;
}

/**
 * The engine side of a unit: starting, running and replacing its script, and taking the requests
 * that other units make of it. The roster runs it; a family does not call it (`Unit` adds the
 * hooks a family writes and the verbs its moves use).
 */
export abstract class UnitEngine {
  readonly control: UnitControl = createUnitControl();
  protected servicesValue: UnitServices | undefined;
  protected readonly reactions = new Reactions();

  protected readonly script = new ActionScript();

  constructor(
    readonly game: UnitContext,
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

  abstract signalResponse(signal: UnitSignal): ActionSelection | undefined;

  /**
   * Sets the running action aside to be resumed; true when it did. `resumeWith` is the selection that
   * sets it aside (a request's): the unit's last selection when it resumes. RULE (the original kept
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

  beginBehavior(behavior: UnitBehavior): void {
    this.reactions.remove('always');
    this.script.begin(behavior);
  }

  beforeFrame(services: UnitServices): void {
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

  advance(services: UnitServices): UnitUpdate {
    if (!this.script.running) {
      throw new Error('Unit has no active animation');
    }

    this.servicesValue = services;
    this.script.tick();

    return { kind: 'unit', removed: this.removed };
  }

  get services(): UnitServices {
    if (!this.servicesValue) {
      throw new Error('Unit is outside a simulation update');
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
      throw new Error('Unit has no default behavior');
    }

    return selection;
  }

  /**
   * What starts when an action ends: the action queued for it, else the default one, not the last (an
   * unit that is not told anything starts over; the last selection only answers what it was doing).
   */
  readSelection(): ActionSelection {
    return this.control.next?.selection ?? this.defaultSelection;
  }

  requestSignal(signal: UnitSignal, policy: Exclude<RequestPolicy, 'none'> = 'interrupt'): void {
    this.control.pending = { selection: this.signalResponse(signal), policy };
  }

  /** Whether a blow of this kind lands on the unit: whether it has a reaction to it. */
  reactsToImpact(impact: Impact): boolean {
    return this.impactResponse(impact) !== undefined;
  }

  requestImpact(impact: Impact): void {
    this.control.pending = { selection: this.impactResponse(impact), policy: 'forced' };
  }
}
