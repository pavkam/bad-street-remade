import type { UnitBehavior } from './action.js';

/**
 * When a reaction is looked at. Both are asked between two steps, when the hold of the step shown has run
 * out: `always` whatever the action allows, until a new action begins; `interruptible` unless nothing may
 * interrupt the action.
 */
export type ReactionPhase = 'always' | 'interruptible';

/** A reaction that fired: what replaces the action, and whether the action it interrupts is kept. */
interface FiredReaction {
  readonly respond: UnitBehavior;
  /** Keep the action it interrupts, to resume it later (setAsideAction), before replacing it. */
  readonly setAside: boolean;
}

interface Reaction {
  readonly test: () => boolean;
  readonly respond: UnitBehavior;
  readonly setAside: boolean;
}

/**
 * The reactions a unit has installed: one per phase. Between two steps a reaction whose test holds
 * fires once and is removed.
 */
export class Reactions {
  private readonly installed: Record<ReactionPhase, Reaction | null> = {
    always: null,
    interruptible: null,
  };

  install(
    phase: ReactionPhase,
    test: () => boolean,
    respond: UnitBehavior,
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
