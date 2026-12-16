// A stage for tests to play: the game's components with a player, a street's encounter or a given cast,
// and the real per-update order, so a test states what it expects instead of copying setup lines.
//
//   const stage = startStreet({ streets, families, streetId: 11 });
//   stage.until(() => stage.present(CHARGER_KIND));      // updates until it is true (null when it never is)
//
//   const stage = startCast({ families, cast: [{ preset: CHARGER_PRESET, x: 300 }] });
//   stage.update(80);                                     // plays 80 updates
import { sourceOf } from './buttons.mjs';
import { GameComponents } from '../../dist/game/components.js';
import { ENTITY_CAPACITY } from '../../dist/game/entities/entity-slots.js';
import { SpawnPreset } from '../../dist/game/entities/spawn-presets.js';

/** The slot of the first player; enemies follow it, so a cast holds at most ENTITY_CAPACITY - 1 of them. */
const PLAYER_SLOT = 0;
const DEFAULT_LIMIT = 600;

class PlayedStage {
  constructor(game) {
    this.game = game;
    this.updates = 0;
    this.services = game.actionFrames.createEntityActionServices({
      controls: sourceOf(0),
      redrawLives() {},
    });
    /** Set by startStreet: the street's encounter is advanced before each update. */
    this.streetPlaying = false;
  }

  /** The five entity slots; slot 0 is the player. */
  get entities() {
    return this.game.entities.items;
  }

  get player() {
    return this.entities[PLAYER_SLOT];
  }

  /** The slots whose kind is `kind`. */
  withKind(kind) {
    return this.entities.filter((entity) => entity.role === kind);
  }

  present(kind) {
    return this.withKind(kind).length > 0;
  }

  /** The first entity of `kind` on the stage; an error naming the kind when there is none. */
  first(kind) {
    const entity = this.withKind(kind)[0];

    if (entity === undefined) {
      throw new RangeError(`No ${kind} on the stage`);
    }

    return entity;
  }

  /** Strike the first `kind` with `impact` (an `Impact` name): what a hit that reached it asks of it. */
  blow(kind, impact) {
    this.game.actors.get(this.entities.indexOf(this.first(kind))).requestImpact(impact);
  }

  /** Time the first `kind` out, as a street's `triggerEnemyTimeouts` does: it plays its timeout response. */
  timeout(kind) {
    this.first(kind).timeout.passed = true;
  }

  /** Play `count` updates in the game's order: encounter, actions, geometry, sprite frames. */
  update(count = 1) {
    for (let n = 0; n < count; n++) {
      if (this.streetPlaying) {
        this.game.stage.advanceEncounters();
      }

      this.game.actors.prepareActions();
      this.game.actionFrames.advanceEntityActionFrames(this.services);
      this.game.entities.actorsMovedSincePicture = true;
      this.game.renderPreparation.prepareEntitiesForRendering();
      this.game.frames.showSelectedPoses();
      this.updates++;
    }
  }

  /** Play updates until `done()` holds; the number of updates it took, or null when `limit` passed first. */
  until(done, limit = DEFAULT_LIMIT) {
    for (let n = 0; n < limit; n++) {
      if (done()) {
        return n;
      }

      this.update();
    }

    return done() ? limit : null;
  }
}

function newGame({ streets, families, random }) {
  const game = new GameComponents(random ?? (() => 0), { streets, families });

  game.session.mode = { kind: 'players', count: 1 };
  game.session.activePlayerOrdinal = 1;

  return game;
}

/** Enter `streetId` at `checkpoint` with one player; its scenario spawns the cast as the street plays. */
export function startStreet({ streets, families, streetId, checkpoint = 0, random }) {
  const game = newGame({ streets, families, random });

  game.session.active.streetId = streetId;
  game.scenes.resetStageAttackProgress();
  game.entityAssets.resetEntityPool();

  const stage = new PlayedStage(game);

  if (!game.stage.startEncounter(streetId, checkpoint)) {
    throw new RangeError(`Street ${streetId} has no entry ${checkpoint}`);
  }

  stage.streetPlaying = true;

  return stage;
}

/**
 * A player and the given enemies, with no street: `cast` lists `{ preset, x? }` in slot order from slot 1
 * (the player takes slot 0 at `playerX`).
 */
export function startCast({ families, cast, playerX = 100, streetId = 1, random }) {
  if (cast.length >= ENTITY_CAPACITY) {
    throw new RangeError(
      `A stage holds ${ENTITY_CAPACITY} entities, the player and ${ENTITY_CAPACITY - 1} enemies`,
    );
  }

  const game = newGame({ families, random });

  game.session.active.streetId = streetId;
  game.scenes.resetStageAttackProgress();
  game.entityAssets.resetEntityPool();
  game.entityAssets.initializeEntityFromDescriptor(
    game.entities.slot(PLAYER_SLOT),
    SpawnPreset.Player,
  );
  game.entities.items[PLAYER_SLOT].x = playerX;

  cast.forEach(({ preset, x }, index) => {
    const slot = PLAYER_SLOT + 1 + index;

    game.entityAssets.initializeEntityFromDescriptor(game.entities.slot(slot), preset);

    if (x !== undefined) {
      game.entities.items[slot].x = x;
    }
  });

  return new PlayedStage(game);
}
