import type { UnitSequence } from '../../unit.js';
import { step } from '../../shared/frames.js';
import type { UnitBeat } from '../../unit-engine.js';
import type { PlayerUnit } from '../player.js';

/** Something the player does: the script of one action, made afresh each time he starts it. */
export abstract class Action {
  constructor(protected readonly player: PlayerUnit) {}

  /** What he does, a step at a time. */
  abstract perform(): UnitSequence;

  /** Shows a pose, held, lifted and moved as the options say. */
  protected show(...pose: Parameters<typeof step>): UnitBeat {
    return this.player.presentFrame(step(...pose));
  }
}

/** An action as a street and the player's orders name it. */
export type ActionClass = new (player: PlayerUnit) => Action;
