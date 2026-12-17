/** Thrown to leave the game: the host stopped it. */
export class GameExit extends Error {
  constructor() {
    super('The game was exited');
  }
}
