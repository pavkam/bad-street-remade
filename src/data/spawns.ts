import { EntityKind } from '../game/entities/kinds.js';
import { SpawnPreset } from '../game/entities/spawn-presets.js';
import {
  type ActorSpawn,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
  enterFacingLeftAt,
  enterFacingRightAt,
} from '../game/entities/entry.js';
import { BULLDOG_SPAWN } from '../game/actors/bulldog/spawn.js';

export type { ActorSpawn };

/**
 * The player's record starts beyond the wrap limit of the player's range (364), so its first
 * motion step places it at the street's left limit (24).
 */
const PLAYER_START_X = 460;

export const actorSpawns = {
  [SpawnPreset.Player]: {
    role: EntityKind.Player,
    health: 10,
    entry: enterFacingRightAt(PLAYER_START_X),
  },
  [SpawnPreset.MafiosoFromRight]: {
    role: EntityKind.Mafioso,
    health: 3,
    entry: ENTER_FROM_RIGHT,
    timeoutSteps: 40,
  },
  [SpawnPreset.BasketBaller]: {
    role: EntityKind.BasketBaller,
    health: 6,
    entry: ENTER_FROM_RIGHT,
  },
  [SpawnPreset.MafiosoBlade]: {
    role: EntityKind.MafiosoBlade,
    health: 3,
    entry: ENTER_AT_OWNER,
  },
  [SpawnPreset.GorillaAttack]: { role: EntityKind.GorillaAttack, health: 3, entry: ENTER_AT_OWNER },
  [SpawnPreset.GrannyFromRight]: {
    role: EntityKind.Granny,
    health: 4,
    entry: ENTER_FROM_RIGHT,
    timeoutSteps: 15,
  },
  [SpawnPreset.Gorilla]: {
    role: EntityKind.Gorilla,
    health: 5,
    entry: enterFacingLeftAt(360),
    timeoutSteps: 90,
  },
  [SpawnPreset.Bulldog]: BULLDOG_SPAWN,
  [SpawnPreset.KarateGuy]: {
    role: EntityKind.KarateGuy,
    health: 4,
    entry: ENTER_FROM_RIGHT,
    timeoutSteps: 80,
  },
  [SpawnPreset.GrannyPurse]: { role: EntityKind.GrannyPurse, health: 3, entry: ENTER_AT_OWNER },
  [SpawnPreset.KarateHands]: { role: EntityKind.KarateHands, health: 3, entry: ENTER_AT_OWNER },
  [SpawnPreset.Basketball]: { role: EntityKind.Basketball, health: 3, entry: ENTER_AT_OWNER },
  [SpawnPreset.MafiosoFromLeft]: {
    role: EntityKind.Mafioso,
    health: 4,
    entry: ENTER_FROM_LEFT,
    timeoutSteps: 30,
  },
  [SpawnPreset.GrannyFromLeft]: {
    role: EntityKind.Granny,
    health: 3,
    entry: ENTER_FROM_LEFT,
    timeoutSteps: 20,
  },
  [SpawnPreset.Fatty]: { role: EntityKind.Fatty, health: 5, entry: ENTER_FROM_RIGHT },
  [SpawnPreset.SpeechBubble]: {
    role: EntityKind.SpeechBubble,
    health: 3,
    entry: ENTER_AT_OWNER,
    timeoutSteps: 3,
  },
  [SpawnPreset.Motorcyclist]: {
    role: EntityKind.Motorcyclist,
    health: 10,
    entry: ENTER_FROM_LEFT,
  },
  [SpawnPreset.InvisibleScalper]: {
    role: EntityKind.InvisibleScalper,
    health: 3,
    entry: ENTER_FROM_LEFT,
  },
  [SpawnPreset.FlyingHeart]: { role: EntityKind.FlyingHeart, health: 3, entry: ENTER_AT_OWNER },
  [SpawnPreset.InvisibleProjectile]: {
    role: EntityKind.InvisibleProjectile,
    health: 3,
    entry: ENTER_AT_OWNER,
  },
  [SpawnPreset.Scalper]: {
    role: EntityKind.Scalper,
    health: 10,
    entry: enterFacingLeftAt(340),
    timeoutSteps: 8,
  },
  [SpawnPreset.Bomb]: { role: EntityKind.Bomb, health: 3, entry: ENTER_AT_OWNER },
} as const satisfies Readonly<Record<SpawnPreset, ActorSpawn>>;
