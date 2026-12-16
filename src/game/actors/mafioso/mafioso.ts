import { EntityKind } from '../../entities/kinds.js';
import { ActorSize } from '../../entities/street-room.js';
import { companion, enemy } from '../enemy.js';
import { MafiosoActor } from './actor.js';
import { MafiosoBladeActor } from './blade-actor.js';
import { hits } from './hits.js';
import { bladeSheet, sheet } from './poses.js';

/** The mafioso: it walks at the player and strikes with a knife, whose blade is a kind of its own. */
export const mafioso = enemy({
  name: EntityKind.Mafioso,
  size: ActorSize.Ordinary,
  poses: sheet,
  // The original has two entries that differ in side, health (3 and 4) and timeout (40 and 30).
  enters: {
    right: { health: 3, timeoutSeconds: 12.8 },
    left: { health: 4, timeoutSeconds: 9.6 },
  },
  hits,
  companions: [
    companion({
      name: EntityKind.MafiosoBlade,
      size: ActorSize.Prop,
      poses: bladeSheet,
      health: 3,
      actor: () => MafiosoBladeActor,
    }),
  ],
  actor: () => MafiosoActor,
});
