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
export interface Reactions {
  readonly installed: Readonly<Record<ReactionPhase, Reaction | null>>;
  install(
    phase: ReactionPhase,
    test: () => boolean,
    respond: UnitBehavior,
    setAside: boolean,
  ): void;
  remove(phase: ReactionPhase): void;
  removeAll(): void;
  fire(phase: ReactionPhase): FiredReaction | null;
}

/** Start an independent pair of reaction slots. */
export function reactions(): Reactions {
  const installed: Record<ReactionPhase, Reaction | null> = { always: null, interruptible: null };
  const reactions: Reactions = {
    installed,

    install(
      phase: ReactionPhase,
      test: () => boolean,
      respond: UnitBehavior,
      setAside: boolean,
    ): void {
      installed[phase] = { test, respond, setAside };
    },

    remove(phase: ReactionPhase): void {
      installed[phase] = null;
    },

    removeAll(): void {
      installed.always = null;
      installed.interruptible = null;
    },

    /** Asks the phase's reaction; when its test holds it is removed and returned. */
    fire(phase: ReactionPhase): FiredReaction | null {
      const reaction = installed[phase];

      if (!reaction?.test()) {
        return null;
      }

      installed[phase] = null;

      return reaction;
    },
  };

  return reactions;
}
