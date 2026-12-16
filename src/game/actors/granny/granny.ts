import { EntityKind } from '../../entities/kinds.js';
import { ActorSize } from '../../entities/street-room.js';
import { companion, enemy } from '../enemy.js';
import { GrannyActor } from './actor.js';
import { purseSheet, sheet } from './poses.js';
import { GrannyPurseActor } from './purse-actor.js';

/** The granny: she walks at the player and swings her purse, which she also throws. */
export const granny = enemy({
  name: EntityKind.Granny,
  size: ActorSize.Ordinary,
  poses: sheet,
  // The original has two entries that differ in side, health (4 and 3) and timeout (15 and 20).
  enters: {
    right: { health: 4, timeoutSeconds: 4.8 },
    left: { health: 3, timeoutSeconds: 6.4 },
  },
  companions: [
    companion({
      name: EntityKind.GrannyPurse,
      size: ActorSize.Prop,
      poses: purseSheet,
      health: 3,
      actor: () => GrannyPurseActor,
    }),
  ],
  actor: () => GrannyActor,
});
