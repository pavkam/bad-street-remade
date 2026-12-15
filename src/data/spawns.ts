import { EntityKind } from '../game/entities/kinds.js';
import { SpawnPreset } from '../game/entities/spawn-presets.js';
import { Facing } from '../game/entities/motion-rules.js';

interface EntryPosition {
  readonly sceneX: number;
  readonly facing: Facing;
}

export interface ActorSpawn {
  /** The entity kind (an EntityKind, or a kind registered beside the built-in ones). */
  readonly role: number;
  readonly health: number;
  readonly entry: EntryPosition;
  /** One timeout step elapses every sixteen entity updates. Omit it for actors without a timer. */
  readonly timeoutSteps?: number;
}

const faceLeftAt = (sceneX: number): EntryPosition => ({ sceneX, facing: Facing.Left });
const faceRightAt = (sceneX: number): EntryPosition => ({ sceneX, facing: Facing.Right });
/**
 * Scene x (two units per pixel) of the street's off-screen band. EntityMotion treats an opponent
 * as outside the street once its near edge is below 24 or at 432 and above, or its far edge at 336
 * and above, and as having left by the right or the left side at x of 390 and above (see
 * OPPONENT_RIGHT_LIMIT, OPPONENT_LEFT_LIMIT and OFFSCREEN_TURN_THRESHOLD there). Both entry
 * points lie in that band, one either side of the 390 turning point.
 */
/** Just past the street's right edge: the opponent walks in facing left. */
const RIGHT_EDGE_ENTRY_X = 380;
/** Just past the street's left edge: the opponent walks in facing right. */
const LEFT_EDGE_ENTRY_X = 400;
/**
 * The player's record starts beyond the wrap limit of the player's range (364), so its first
 * motion step places it at the street's left limit (24).
 */
const PLAYER_START_X = 460;
// Linked actors start at zero before their owner positions them.
const linkedOrigin = faceRightAt(0);

export const actorSpawns = {
  [SpawnPreset.Player]: { role: EntityKind.Player, health: 10, entry: faceRightAt(PLAYER_START_X) },
  [SpawnPreset.MafiosoFromRight]: {
    role: EntityKind.Mafioso,
    health: 3,
    entry: faceLeftAt(RIGHT_EDGE_ENTRY_X),
    timeoutSteps: 40,
  },
  [SpawnPreset.BasketBaller]: {
    role: EntityKind.BasketBaller,
    health: 6,
    entry: faceLeftAt(RIGHT_EDGE_ENTRY_X),
  },
  [SpawnPreset.MafiosoBlade]: {
    role: EntityKind.MafiosoBlade,
    health: 3,
    entry: linkedOrigin,
  },
  [SpawnPreset.GorillaAttack]: { role: EntityKind.GorillaAttack, health: 3, entry: linkedOrigin },
  [SpawnPreset.GrannyFromRight]: {
    role: EntityKind.Granny,
    health: 4,
    entry: faceLeftAt(RIGHT_EDGE_ENTRY_X),
    timeoutSteps: 15,
  },
  [SpawnPreset.Gorilla]: {
    role: EntityKind.Gorilla,
    health: 5,
    entry: faceLeftAt(360),
    timeoutSteps: 90,
  },
  [SpawnPreset.Bulldog]: {
    role: EntityKind.Bulldog,
    health: 5,
    entry: faceRightAt(LEFT_EDGE_ENTRY_X),
    timeoutSteps: 30,
  },
  [SpawnPreset.KarateGuy]: {
    role: EntityKind.KarateGuy,
    health: 4,
    entry: faceLeftAt(RIGHT_EDGE_ENTRY_X),
    timeoutSteps: 80,
  },
  [SpawnPreset.GrannyPurse]: { role: EntityKind.GrannyPurse, health: 3, entry: linkedOrigin },
  [SpawnPreset.KarateHands]: { role: EntityKind.KarateHands, health: 3, entry: linkedOrigin },
  [SpawnPreset.Basketball]: { role: EntityKind.Basketball, health: 3, entry: linkedOrigin },
  [SpawnPreset.MafiosoFromLeft]: {
    role: EntityKind.Mafioso,
    health: 4,
    entry: faceRightAt(LEFT_EDGE_ENTRY_X),
    timeoutSteps: 30,
  },
  [SpawnPreset.GrannyFromLeft]: {
    role: EntityKind.Granny,
    health: 3,
    entry: faceRightAt(LEFT_EDGE_ENTRY_X),
    timeoutSteps: 20,
  },
  [SpawnPreset.Fatty]: { role: EntityKind.Fatty, health: 5, entry: faceLeftAt(RIGHT_EDGE_ENTRY_X) },
  [SpawnPreset.SpeechBubble]: {
    role: EntityKind.SpeechBubble,
    health: 3,
    entry: linkedOrigin,
    timeoutSteps: 3,
  },
  [SpawnPreset.Motorcyclist]: {
    role: EntityKind.Motorcyclist,
    health: 10,
    entry: faceRightAt(LEFT_EDGE_ENTRY_X),
  },
  [SpawnPreset.InvisibleScalper]: {
    role: EntityKind.InvisibleScalper,
    health: 3,
    entry: faceRightAt(LEFT_EDGE_ENTRY_X),
  },
  [SpawnPreset.FlyingHeart]: { role: EntityKind.FlyingHeart, health: 3, entry: linkedOrigin },
  [SpawnPreset.InvisibleProjectile]: {
    role: EntityKind.InvisibleProjectile,
    health: 3,
    entry: linkedOrigin,
  },
  [SpawnPreset.Scalper]: {
    role: EntityKind.Scalper,
    health: 10,
    entry: faceLeftAt(340),
    timeoutSteps: 8,
  },
  [SpawnPreset.Bomb]: { role: EntityKind.Bomb, health: 3, entry: linkedOrigin },
} as const satisfies Readonly<Record<SpawnPreset, ActorSpawn>>;
