import { EntityKind } from '../../entities/kinds.js';
import { ActorSize } from '../../entities/street-room.js';
import { Impact } from '../action.js';
import { companion, enemy } from '../enemy.js';
import { hit, InteractionId } from '../interactions.js';
import { BasketBallerActor } from './actor.js';
import { BasketballActor } from './ball-actor.js';
import { ballSheet, sheet } from './poses.js';

/** The basket baller: it dribbles at the player and throws the ball. */
export const basketBaller = enemy({
  name: EntityKind.BasketBaller,
  size: ActorSize.Tall,
  poses: sheet,
  enters: { right: { health: 6 } },
  hits: {
    [InteractionId.Basketball]: hit(Impact.Combination, {
      height: 30,
      near: 0,
      far: 32,
      damage: 4,
    }),
  },
  companions: [
    companion({
      name: EntityKind.Basketball,
      size: ActorSize.Prop,
      poses: ballSheet,
      health: 3,
      actor: () => BasketballActor,
    }),
  ],
  actor: () => BasketBallerActor,
});
