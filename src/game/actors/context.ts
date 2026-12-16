import type { ScorePlayer } from '../audio/score-player.js';
import type { Facing } from '../entities/motion-rules.js';
import type { EntityAssets } from '../entities/assets.js';
import type { EntityKind } from '../entities/kinds.js';
import type { EntityGeometry } from '../entities/geometry.js';
import type { EntityPool } from '../entities/pool.js';
import type { RandomInteger } from '../random.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';
import type { GameHud } from '../session/hud.js';
import type { GameInput } from '../input/controls.js';
import type { PlayerScore } from '../session/score.js';
import type { PlayerSession } from '../session/players.js';
import type { StreetRegistry } from '../streets/registry.js';
import type { KnownNames } from './names.js';
import type { ActorRoster } from './registry.js';
import type { PurseBonus } from './granny/purse-bonus.js';
import type { EntityRoleDefinition } from './family-tables.js';
import type { InteractionDefinition, InteractionId } from './interactions.js';
import type { ActorSheets } from './sheets.js';

/**
 * What actors of one kind share, one value for all of them, as in the original (which held each
 * once): a second actor starting one changes what the first still reads. Two grannies roll against
 * the one chance; one gorilla's throw keeps every arm in the air swinging; two actors that reappear
 * after a wait share where they come back and the facing they saved (they can be alive together,
 * tests/effect-shared-values.test.mjs). The values keep what the last actor left in them, so a
 * gorilla's flag or a granny's chance outlives the stage that set it.
 */
export interface SharedValues {
  /** Every gorilla and every flying arm: while a gorilla is throwing, every arm in the air keeps swinging. */
  armsKeepSwinging: boolean;
  /** Every granny: the chance in percent that she throws her purse each time she looks; none until one sets it. */
  throwChancePercent: number;
  /** The effect actors that reappear: the facing an actor had when it last saved its action, to notice when it turns. */
  facingSnapshot: Facing;
  /** The effect actors that reappear: where an actor reappears and the steps left before it does. */
  recovery: { x: number; ticksRemaining: number };
}

/**
 * Everything an actor may use of the game, and nothing else: this is the enemy-authoring surface.
 * GameComponents builds one context and hands it to every actor class (`ActorClass`); an actor
 * keeps it as `game`. Each member is the narrowest slice of its subsystem that actors reach.
 */
export interface ActorContext {
  /** The artwork and pose sheet of every entity kind, by kind. */
  readonly roles: Readonly<Record<EntityKind, EntityRoleDefinition>>;
  /** The pose sheet of every kind, and which kind each pose belongs to. */
  readonly sheets: ActorSheets;
  /** The impacts, signals and behaviours in use: the shipped ones and the families'. */
  readonly names: KnownNames;
  /** Hit reach, by interaction id. */
  readonly interactions: Readonly<Record<InteractionId, InteractionDefinition>>;
  /** The five entity slots. */
  readonly entities: EntityPool;
  /** The values that actors of one kind share (see SharedValues). */
  readonly shared: SharedValues;
  /** The other actors, by entity slot. */
  readonly actors: Pick<ActorRoster, 'create' | 'get' | 'of'>;
  /** Spawning, changing an actor's size and taking an actor out of the street's room. */
  readonly entityAssets: Pick<
    EntityAssets,
    'initializeEntityFromDescriptor' | 'leaveRoom' | 'changeSize'
  >;
  /** Anchors, frames and finding the entity an interaction reaches. */
  readonly geometry: Pick<
    EntityGeometry,
    'findEntityForInteraction' | 'measureFarAnchor' | 'measureNearAnchor' | 'updateFloorStanding'
  >;
  /** Sound requests and their priorities. */
  readonly audio: Pick<ScorePlayer, 'play' | 'playMusic' | 'playing'>;
  /** The grannies' purse counters of the player whose turn it is. */
  readonly purse: Pick<PurseBonus, 'grow' | 'spend' | 'chanceSteps' | 'noteGrowth'>;
  /** Awarding score. */
  readonly score: Pick<PlayerScore, 'award'>;
  /** Which player and street are active, and the session mode. */
  readonly session: Pick<PlayerSession, 'active' | 'activePlayerOrdinal' | 'mode'>;
  /** Street definitions, for the stage's reach. */
  readonly streets: Pick<StreetRegistry, 'definition'>;
  /** The controls the player's actor reads, live or from the attract demo. */
  readonly input: Pick<GameInput, 'controls' | 'readActiveControls' | 'readDemoButtons'>;
  /** The second player's slot, for the status panel an actor addresses. */
  readonly hud: Pick<GameHud, 'opponent'>;
  /** What an actor asks of the renderer: prop line drawing and boundary responses. */
  readonly renderer: Pick<SceneRenderer, 'drawPropWithSingleLines' | 'response'>;
  /** The game's random source (injectable in tests). */
  readonly randomInteger: RandomInteger;
}
