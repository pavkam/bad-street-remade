import type { SessionOptions } from './index.js';
import type { PlayerName } from './player.js';
import { BaseSession } from './session.js';

/** A game of one or two players: player one's turn, and everyone's lives full. */
export abstract class PlayerSession extends BaseSession {
  turn: PlayerName = 'first';
  readonly isDemo = false;

  constructor(options: SessionOptions) {
    const { rules, streetId } = options;

    super(options, { lives: rules.startingLives, streetId, stageNumber: streetId });
  }
}
