import { ActorKind } from '../kinds.js';
import { ActorSize } from '../../playfield/actor-size.js';
import { enterFacingRightAt } from '../entry.js';
import { GameParameters } from '../../parameters.js';
import { PLAYER_START_X } from '../../playfield/landmarks.js';
import { enemy } from '../enemy.js';
import { PlayerActor } from './actor.js';
import { hits } from './hits.js';
import { sheet } from './poses.js';

/** The player: the one actor a game starts where it puts it. */
export const player = enemy({
  name: ActorKind.Player,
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
