import { EntityKind } from '../../entities/kinds.js';
import { ActorSize } from '../../entities/street-room.js';
import { Impact } from '../action.js';
import { enemy } from '../enemy.js';
import { hit, InteractionId } from '../interactions.js';
import { MotorcyclistActor } from './actor.js';
import { sheet } from './poses.js';

/** The motorcyclist rides in from the left edge and through the street. */
export const motorcyclist = enemy({
  name: EntityKind.Motorcyclist,
  size: ActorSize.BothPlaces,
  poses: sheet,
  enters: { left: { health: 10 } },
  hits: {
    [InteractionId.RidingMotorcyclist]: hit(Impact.Knockdown, { height: 32, near: 60, far: 116 }),
  },
  actor: () => MotorcyclistActor,
});
