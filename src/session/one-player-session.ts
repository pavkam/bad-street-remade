import { PlayerSession } from './player-session.js';

/** A game of one player. */
export class OnePlayerSession extends PlayerSession {
  readonly isTwoPlayerGame = false;
}
