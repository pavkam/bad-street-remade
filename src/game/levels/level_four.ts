import {
  fourthStreet,
  type FourthStreetEntry,
  playFourthStreet,
} from '../../scenarios/level-four.js';
import type { GameComponents } from '../components.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelScrollGate } from './level.js';

export { fourthStreet as LEVEL_FOUR_DEFINITION };
export type LevelFourCheckpoint = FourthStreetEntry;

export class LevelFour extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: FourthStreetEntry,
    scrollGate: LevelScrollGate,
  ) {
    super(game, fourthStreet, scrollGate);
  }

  protected override execute(): ScriptSequence<boolean> {
    return playFourthStreet(this, this.entryCheckpoint);
  }
}
