import {
  playSeventhStreet,
  seventhStreet,
  type SeventhStreetEntry,
} from '../../scenarios/level-seven.js';
import type { GameComponents } from '../components.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelScrollGate } from './level.js';

export { seventhStreet as LEVEL_SEVEN_DEFINITION };
export type LevelSevenCheckpoint = SeventhStreetEntry;

export class LevelSeven extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: SeventhStreetEntry,
    scrollGate: LevelScrollGate,
  ) {
    super(game, seventhStreet, scrollGate);
  }

  protected override execute(): ScriptSequence<boolean> {
    return playSeventhStreet(this, this.entryCheckpoint);
  }
}
