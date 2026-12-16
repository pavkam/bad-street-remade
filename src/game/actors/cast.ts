import { type ActorClasses, ActorRoster } from './registry.js';
import type { ActorContext } from './context.js';
import {
  actorClassesOf,
  type ActorFamily,
  checkFamilies,
  interactionsOf,
  rolesOf,
  sheetsOf,
  spawnsOf,
} from './families.js';
import { knownNamesOf } from './names.js';
import { ActorScheduler } from './scheduler.js';
import { newSharedByKind, type SharedByKind } from './shared-by-kind.js';
import type { ActorSpawn } from '../entities/entry.js';
import { EntityAssets } from '../entities/assets.js';
import { EntityFrames } from '../entities/frames.js';
import { EntityGeometry } from '../entities/geometry.js';
import type { EntityPool } from '../entities/pool.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';

/** What the rest of the game gives the cast once it exists: the parts an actor reaches besides the cast itself. */
export type CastSurroundings = Pick<
  ActorContext,
  | 'audio'
  | 'score'
  | 'session'
  | 'purse'
  | 'streets'
  | 'input'
  | 'hud'
  | 'renderer'
  | 'randomInteger'
>;

/**
 * The actors of a game: the families that bring their kinds, spawns and hits, the entity pool, the
 * roster that builds an actor for each occupied slot, and what they draw on (geometry, artwork,
 * frames, the scheduler). It hides how a family list becomes the tables the parts read, and the one
 * cycle that is real: an actor reaches the others through its context, which holds the roster and the
 * parts built with it, so the context is made and handed to the roster in `complete`, once the rest of
 * the game (the session, the HUD, the score) exists.
 */
export class Cast {
  /** The spawn presets of the game's families, by preset. */
  readonly spawns: Readonly<Record<string, ActorSpawn>>;
  readonly actorClasses: ActorClasses;
  readonly actors: ActorRoster;
  readonly frames: EntityFrames;
  readonly geometry: EntityGeometry;
  readonly entityAssets: EntityAssets;
  /** The values all actors of a kind share. */
  readonly sharedByKind: SharedByKind = newSharedByKind();

  private readonly roles: ActorContext['roles'];
  private readonly sheets: ActorContext['sheets'];
  private readonly interactions: ActorContext['interactions'];
  private readonly names: ActorContext['names'];
  private completed: { actionFrames: ActorScheduler; actorContext: ActorContext } | undefined;

  constructor(
    families: readonly ActorFamily[],
    readonly entities: EntityPool,
    renderer: SceneRenderer,
  ) {
    checkFamilies(families);
    this.roles = rolesOf(families);
    this.sheets = sheetsOf(families);
    this.interactions = interactionsOf(families);
    this.names = knownNamesOf(families);
    this.actorClasses = actorClassesOf(families);
    this.spawns = spawnsOf(families);
    this.actors = new ActorRoster({ entities, actorClasses: this.actorClasses });
    this.frames = new EntityFrames(entities);
    this.geometry = new EntityGeometry(entities, this.actors);
    this.entityAssets = new EntityAssets(entities, this.actors, this.roles, this.spawns, renderer);
  }

  /** What actors may use of the game; see ActorContext. */
  get actorContext(): ActorContext {
    return this.finished.actorContext;
  }

  /** Runs the actors of each update. */
  get actionFrames(): ActorScheduler {
    return this.finished.actionFrames;
  }

  /** A new session starts with no actor and every entity record back at its starting values. */
  resetForNewSession(): void {
    this.actors.clear();
    this.entities.resetForNewSession();
    this.sharedByKind.player.jumpMomentum = 0;
  }

  /** Makes the actors' context from the cast and the rest of the game and gives it to the roster. */
  complete(game: CastSurroundings): void {
    this.completed = {
      actionFrames: new ActorScheduler({
        actors: this.actors,
        entities: this.entities,
        sharedByKind: this.sharedByKind,
        entityAssets: this.entityAssets,
        session: game.session,
        streets: game.streets,
      }),
      actorContext: {
        roles: this.roles,
        sheets: this.sheets,
        interactions: this.interactions,
        names: this.names,
        entities: this.entities,
        sharedByKind: this.sharedByKind,
        actors: this.actors,
        entityAssets: this.entityAssets,
        geometry: this.geometry,
        ...game,
      },
    };
    this.actors.supply(this.completed.actorContext);
  }

  private get finished(): { actionFrames: ActorScheduler; actorContext: ActorContext } {
    if (!this.completed) {
      throw new Error('The cast is not complete: the rest of the game has not been given to it');
    }

    return this.completed;
  }
}
