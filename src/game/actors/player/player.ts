import { EntityKind } from '../../entities/kinds.js';
import { ActorSize } from '../../entities/street-room.js';
import { enterFacingRightAt } from '../../entities/entry.js';
import { GameParameters } from '../../parameters.js';
import { PLAYER_START_X } from '../../entities/playfield.js';
import { enemy } from '../enemy.js';
import { PlayerActor } from './actor.js';
import { hits } from './hits.js';
import { sheet } from './poses.js';

/** The player: the one actor a game starts where it puts it. */
export const player = enemy({
  name: EntityKind.Player,
  size: ActorSize.Player,
  poses: sheet,
  enters: {
    start: {
      health: GameParameters.player.maxHealth,
      entry: enterFacingRightAt(PLAYER_START_X),
    },
  },
  hits,
  actor: () => PlayerActor,
});
