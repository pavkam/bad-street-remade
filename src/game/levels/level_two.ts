import {
  playSecondStreet,
  secondStreet,
  type SecondStreetEntry,
} from '../../scenarios/level-two.js';
import type { GameComponents } from '../components.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelScrollGate } from './level.js';

export { secondStreet as LEVEL_TWO_DEFINITION };
export type LevelTwoCheckpoint = SecondStreetEntry;

export class LevelTwo extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: SecondStreetEntry,
    scrollGate: LevelScrollGate,
  ) {
    super(game, secondStreet, scrollGate);
  }

  protected override execute(): ScriptSequence<boolean> {
    return playSecondStreet(this, this.entryCheckpoint);
  }
}
