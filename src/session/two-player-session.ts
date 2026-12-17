import { PlayerSession } from './player-session.js';

/** A game of two players, who play in turn: a lost life passes it. */
export class TwoPlayerSession extends PlayerSession {
  readonly isTwoPlayerGame = true;

  override passTurn(): boolean {
    if (this.alternate.lives === 0) {
      return false;
    }

    this.turn = this.turn === 'first' ? 'second' : 'first';
    this.active.earnsTimeBonus = false;

    return true;
  }
}
