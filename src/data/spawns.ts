import { EntityKind } from '../game/entities/kinds.js';
import { SpawnPreset } from '../game/entities/spawn-presets.js';
import { type ActorSpawn, enterFacingRightAt } from '../game/entities/entry.js';
import { BULLDOG_SPAWN } from '../game/actors/bulldog/spawn.js';
import {
  BOMB_SPAWN,
  FLYING_HEART_SPAWN,
  INVISIBLE_PROJECTILE_SPAWN,
  SPEECH_BUBBLE_SPAWN,
} from '../game/actors/props/spawn.js';
import { INVISIBLE_SCALPER_SPAWN, SCALPER_SPAWN } from '../game/actors/scalper/spawn.js';
import { MOTORCYCLIST_SPAWN } from '../game/actors/motorcyclist/spawn.js';
import { FATTY_SPAWN } from '../game/actors/fatty/spawn.js';
import { KARATE_GUY_SPAWN, KARATE_HANDS_SPAWN } from '../game/actors/karate/spawn.js';
import { BASKET_BALLER_SPAWN, BASKETBALL_SPAWN } from '../game/actors/basket-baller/spawn.js';
import {
  MAFIOSO_BLADE_SPAWN,
  MAFIOSO_FROM_LEFT_SPAWN,
  MAFIOSO_FROM_RIGHT_SPAWN,
} from '../game/actors/mafioso/spawn.js';
import { GORILLA_ATTACK_SPAWN, GORILLA_SPAWN } from '../game/actors/gorilla/spawn.js';
import {
  GRANNY_FROM_LEFT_SPAWN,
  GRANNY_FROM_RIGHT_SPAWN,
  GRANNY_PURSE_SPAWN,
} from '../game/actors/granny/spawn.js';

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
  [SpawnPreset.MafiosoFromRight]: MAFIOSO_FROM_RIGHT_SPAWN,
  [SpawnPreset.BasketBaller]: BASKET_BALLER_SPAWN,
  [SpawnPreset.MafiosoBlade]: MAFIOSO_BLADE_SPAWN,
  [SpawnPreset.GorillaAttack]: GORILLA_ATTACK_SPAWN,
  [SpawnPreset.GrannyFromRight]: GRANNY_FROM_RIGHT_SPAWN,
  [SpawnPreset.Gorilla]: GORILLA_SPAWN,
  [SpawnPreset.Bulldog]: BULLDOG_SPAWN,
  [SpawnPreset.KarateGuy]: KARATE_GUY_SPAWN,
  [SpawnPreset.GrannyPurse]: GRANNY_PURSE_SPAWN,
  [SpawnPreset.KarateHands]: KARATE_HANDS_SPAWN,
  [SpawnPreset.Basketball]: BASKETBALL_SPAWN,
  [SpawnPreset.MafiosoFromLeft]: MAFIOSO_FROM_LEFT_SPAWN,
  [SpawnPreset.GrannyFromLeft]: GRANNY_FROM_LEFT_SPAWN,
  [SpawnPreset.Fatty]: FATTY_SPAWN,
  [SpawnPreset.SpeechBubble]: SPEECH_BUBBLE_SPAWN,
  [SpawnPreset.Motorcyclist]: MOTORCYCLIST_SPAWN,
  [SpawnPreset.InvisibleScalper]: INVISIBLE_SCALPER_SPAWN,
  [SpawnPreset.FlyingHeart]: FLYING_HEART_SPAWN,
  [SpawnPreset.InvisibleProjectile]: INVISIBLE_PROJECTILE_SPAWN,
  [SpawnPreset.Scalper]: SCALPER_SPAWN,
  [SpawnPreset.Bomb]: BOMB_SPAWN,
} as const satisfies Readonly<Record<SpawnPreset, ActorSpawn>>;
