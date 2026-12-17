/** Thrown by a host to end a run its test has seen enough of; `Game.run` rejects with it. */
export class StopRun extends Error {
  constructor() {
    super('The test stopped the run');
  }
}
