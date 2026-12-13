import {
  playThirdStreet,
  thirdStreet,
  type ThirdStreetEntry,
} from '../../scenarios/level-three.js';
import type { GameComponents } from '../components.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelScrollGate } from './level.js';

export { thirdStreet as LEVEL_THREE_DEFINITION };
export type LevelThreeCheckpoint = ThirdStreetEntry;

export class LevelThree extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: ThirdStreetEntry,
    scrollGate: LevelScrollGate,
  ) {
    super(game, thirdStreet, scrollGate);
  }

  protected override execute(): ScriptSequence<boolean> {
    return playThirdStreet(this, this.entryCheckpoint);
  }
}
