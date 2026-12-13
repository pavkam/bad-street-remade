import { fifthStreet, type FifthStreetEntry, playFifthStreet } from '../../scenarios/level-five.js';
import type { GameComponents } from '../components.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelScrollGate } from './level.js';

export { fifthStreet as LEVEL_FIVE_DEFINITION };
export type LevelFiveCheckpoint = FifthStreetEntry;

export class LevelFive extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: FifthStreetEntry,
    scrollGate: LevelScrollGate,
  ) {
    super(game, fifthStreet, scrollGate);
  }

  protected override execute(): ScriptSequence<boolean> {
    return playFifthStreet(this, this.entryCheckpoint);
  }
}
