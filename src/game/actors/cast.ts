import type { ActorFamily } from './families.js';
import {
  actorClassesOf,
  interactionsOf,
  rolesOf,
  sheetsOf,
  soundsOf,
  spawnsOf,
} from './family-tables.js';
import { checkFamilies } from './family-checks.js';
import { knownNamesOf } from './names.js';
import type { ActorClasses } from './registry.js';
import type { ActorContext } from './context.js';
import { newSharedByKind, type SharedByKind } from './shared-by-kind.js';
import type { ActorSpawn } from '../entities/entry.js';

/**
 * The tables a list of actor families makes: the entity kinds and their classes, the sprite sheets,
 * the hits, the spawn presets, and the values all actors of a kind share. It is the only place a
 * family list is read; the roster, the artwork and the scheduler that use the tables are built from
 * them by the game (GameComponents).
 */
export class Cast {
  /** The spawn presets of the game's families, by preset. */
  readonly spawns: Readonly<Record<string, ActorSpawn>>;
  readonly actorClasses: ActorClasses;
  /** The cues and instruments the families bring beside the shipped ones. */
  readonly sounds: ReturnType<typeof soundsOf>;
  readonly roles: ActorContext['roles'];
  readonly sheets: ActorContext['sheets'];
  readonly interactions: ActorContext['interactions'];
  readonly names: ActorContext['names'];
  /** The values all actors of a kind share. */
  readonly sharedByKind: SharedByKind = newSharedByKind();

  constructor(families: readonly ActorFamily[]) {
    checkFamilies(families);
    this.roles = rolesOf(families);
    this.sheets = sheetsOf(families);
    this.interactions = interactionsOf(families);
    this.names = knownNamesOf(families);
    this.actorClasses = actorClassesOf(families);
    this.spawns = spawnsOf(families);
    this.sounds = soundsOf(families);
  }

  /** A new session starts with the shared values back at their starting values. */
  resetForNewSession(): void {
    this.sharedByKind.player.jumpMomentum = 0;
  }
}
