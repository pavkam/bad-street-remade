import { validateBoolean, validateMethods } from '../utils.js';
import type { BehaviorFactory } from './unit-script.js';

/** Check between poses, either unconditionally or only while the action allows interruptions. */
export type ReactionPhase = 'always' | 'interruptible';

/** The first true condition selects the move. A resumable interruption keeps the current action. */
export interface Reaction {
  readonly when: () => boolean;
  readonly play: BehaviorFactory;
  readonly setAside?: boolean;
}

/** One ordered list of alternatives per phase. Reinstalling replaces that phase's whole decision. */
export interface Reactions {
  readonly install: (phase: ReactionPhase, ...choices: [Reaction, ...Reaction[]]) => void;
  has(phase: ReactionPhase): boolean;
  readonly remove: (phase: ReactionPhase) => void;
  removeAll(): void;
  fire(phase: ReactionPhase): Reaction | undefined;
}

function validatePhase(phase: unknown): void {
  if (phase !== 'always' && phase !== 'interruptible') {
    throw new RangeError('Unknown reaction phase');
  }
}

/** Give one unit its own pending responses to changes in the street or its partners. */
export function reactions(): Reactions {
  const pending = new Map<ReactionPhase, readonly Reaction[]>();

  return {
    install(phase, ...choices) {
      validatePhase(phase);

      if (!choices.length) {
        throw new RangeError('A reaction needs a condition and a move');
      }

      for (const choice of choices) {
        validateMethods(choice, 'choice', 'when', 'play');

        if (choice.setAside !== undefined) {
          validateBoolean(choice.setAside, 'choice.setAside');
        }
      }

      pending.set(phase, choices);
    },
    has(phase) {
      validatePhase(phase);

      return pending.has(phase);
    },
    remove(phase) {
      validatePhase(phase);
      pending.delete(phase);
    },
    removeAll() {
      pending.clear();
    },
    fire(phase) {
      validatePhase(phase);

      const choices = pending.get(phase);

      for (const choice of choices ?? []) {
        const ready = choice.when();

        // A condition can change the decision while it is being evaluated.
        if (pending.get(phase) !== choices) {
          break;
        }

        if (ready) {
          pending.delete(phase);

          return choice;
        }
      }

      return undefined;
    },
  };
}
