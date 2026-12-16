import { EntityKind } from '../../entities/kinds.js';
import { ActorSize } from '../../entities/street-room.js';
import { ENTER_FROM_RIGHT_X } from '../../entities/playfield.js';
import { enterFacingLeftAt } from '../../entities/entry.js';
import { companion, enemy } from '../enemy.js';
import { GorillaActor } from './actor.js';
import { GorillaAttackActor } from './attack-actor.js';
import { hits } from './hits.js';
import { attackSheet, sheet } from './poses.js';

/** The gorilla enters this far nearer the street than the usual entry from the right. */
const GORILLA_ENTRY_NEARER_UNITS = 20;

/** The gorilla: it throws bananas and swings its arms. */
export const gorilla = enemy({
  name: EntityKind.Gorilla,
  size: ActorSize.Ordinary,
  poses: sheet,
  enters: {
    right: {
      health: 5,
      entry: enterFacingLeftAt(ENTER_FROM_RIGHT_X - GORILLA_ENTRY_NEARER_UNITS),
      timeoutSeconds: 28.8,
    },
  },
  hits,
  companions: [
    companion({
      name: EntityKind.GorillaAttack,
      size: ActorSize.Prop,
      poses: attackSheet,
      health: 3,
      actor: () => GorillaAttackActor,
    }),
  ],
  actor: () => GorillaActor,
});
