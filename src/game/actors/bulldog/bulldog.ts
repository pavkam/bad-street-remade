import { EntityKind } from '../../entities/kinds.js';
import { ActorSize } from '../../entities/street-room.js';
import { Impact } from '../action.js';
import { enemy } from '../enemy.js';
import { hit, InteractionId } from '../interactions.js';
import { BulldogActor } from './actor.js';
import { sheet } from './poses.js';

/** The bulldog trots in from the left edge, bites, and gives up after a while. */
export const bulldog = enemy({
  name: EntityKind.Bulldog,
  size: ActorSize.Ordinary,
  poses: sheet,
  enters: { left: { health: 5, timeoutSeconds: 9.6 } },
  hits: {
    [InteractionId.Bite]: hit(Impact.Combination, { height: 26, near: 14, far: 40, damage: 3 }),
  },
  actor: () => BulldogActor,
});
