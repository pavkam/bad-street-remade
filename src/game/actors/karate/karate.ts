import { EntityKind } from '../../entities/kinds.js';
import { ActorSize } from '../../entities/street-room.js';
import { companion, enemy } from '../enemy.js';
import { KarateGuyActor } from './actor.js';
import { KarateHandsActor } from './hands-actor.js';
import { hits } from './hits.js';
import { handsSheet, sheet } from './poses.js';

/** The karate guy: it rolls at the player and sends hands of its own. */
export const karateGuy = enemy({
  name: EntityKind.KarateGuy,
  size: ActorSize.Ordinary,
  poses: sheet,
  enters: { right: { health: 4, timeoutSeconds: 25.6 } },
  hits,
  companions: [
    companion({
      name: EntityKind.KarateHands,
      size: ActorSize.Prop,
      poses: handsSheet,
      health: 3,
      actor: () => KarateHandsActor,
    }),
  ],
  actor: () => KarateGuyActor,
});
