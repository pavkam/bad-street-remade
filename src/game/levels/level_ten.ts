import { playTenthStreet, tenthStreet, type TenthStreetEntry } from '../../scenarios/level-ten.js';
import type { GameComponents } from '../components.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelScrollGate } from './level.js';

export { tenthStreet as LEVEL_TEN_DEFINITION };
export type LevelTenCheckpoint = TenthStreetEntry;

export class LevelTen extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: TenthStreetEntry,
    scrollGate: LevelScrollGate,
  ) {
    super(game, tenthStreet, scrollGate);
  }

  protected override execute(): ScriptSequence<boolean> {
    return playTenthStreet(this, this.entryCheckpoint);
  }
}
