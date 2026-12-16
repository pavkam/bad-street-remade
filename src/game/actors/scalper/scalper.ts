import { EntityKind } from '../../entities/kinds.js';
import { ActorSize } from '../../entities/street-room.js';
import { ENTER_FROM_LEFT, enterFacingLeftAt } from '../../entities/entry.js';
import { ENTER_FROM_RIGHT_X } from '../../entities/playfield.js';
import { companion, enemy } from '../enemy.js';
import { InvisibleScalperActor, ScalperActor } from './actor.js';
import { invisibleSheet, sheet } from './poses.js';

/** The scalper enters this far nearer the street than the usual entry from the right. */
const SCALPER_ENTRY_NEARER_UNITS = 40;

/** The scalper: it waits for the player, then shows its coat. */
export const scalper = enemy({
  name: EntityKind.Scalper,
  size: ActorSize.Ordinary,
  poses: sheet,
  enters: {
    right: {
      health: 10,
      entry: enterFacingLeftAt(ENTER_FROM_RIGHT_X - SCALPER_ENTRY_NEARER_UNITS),
      timeoutSeconds: 2.56,
    },
  },
  companions: [
    companion({
      name: EntityKind.InvisibleScalper,
      size: ActorSize.Ordinary,
      poses: invisibleSheet,
      health: 3,
      entry: ENTER_FROM_LEFT,
      actor: () => InvisibleScalperActor,
    }),
  ],
  actor: () => ScalperActor,
});
