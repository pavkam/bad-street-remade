import { EntityKind } from '../../entities/kinds.js';
import { ActorSize } from '../../entities/street-room.js';
import { Impact } from '../action.js';
import { enemy } from '../enemy.js';
import { hit, InteractionId } from '../interactions.js';
import { FattyActor } from './actor.js';
import { sheet } from './poses.js';

/** The fatty: it walks at the player and bumps with its belly. */
export const fatty = enemy({
  name: EntityKind.Fatty,
  size: ActorSize.Ordinary,
  poses: sheet,
  enters: { right: { health: 5 } },
  hits: { [InteractionId.Belly]: hit(Impact.Linked, { height: 40, near: 24, far: 50 }) },
  actor: () => FattyActor,
});
