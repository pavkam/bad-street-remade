import type { ActorSequence } from '../../actor.js';
import { step } from '../../shared/frames.js';
import type { ActorBeat } from '../../actor-engine.js';
import type { PlayerActor } from '../player.js';

/** Something the player does: the script of one action, made afresh each time he starts it. */
export abstract class Action {
  constructor(protected readonly player: PlayerActor) {}

  /** What he does, a step at a time. */
  abstract perform(): ActorSequence;

  /** Shows a pose, held, lifted and moved as the options say. */
  protected show(...pose: Parameters<typeof step>): ActorBeat {
    return this.player.presentFrame(step(...pose));
  }
}

/** An action as a street and the player's orders name it. */
export type ActionClass = new (player: PlayerActor) => Action;
