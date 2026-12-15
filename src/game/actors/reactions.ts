import type { ActorBehavior } from './action.js';

/** When a reaction is looked at: before every update, or only while the action can be interrupted. */
export type ReactionPhase = 'always' | 'interruptible';

/** A reaction that fired: what replaces the action, and whether the action it interrupts is kept. */
export interface FiredReaction {
  readonly respond: ActorBehavior;
  /** Keep the action it interrupts, to resume it later (setAsideAction), before replacing it. */
  readonly setAside: boolean;
}

interface Reaction extends FiredReaction {
  readonly test: () => boolean;
}

/**
 * The reactions an actor has installed: one per phase. Before each update a reaction whose test holds
 * fires once and is removed; a test only asks.
 */
export class Reactions {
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

  /** Changes what the waiting reaction of a phase does; there is nothing to change when it has none. */
  respondWith(phase: ReactionPhase, respond: ActorBehavior): void {
    const reaction = this.installed[phase];

    if (reaction) {
      this.installed[phase] = { ...reaction, respond };
    }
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
