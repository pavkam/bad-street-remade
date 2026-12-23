// A stage for tests to play: the game's components with a player, a street's encounter or a given cast,
// and the real per-update order, so a test states what it expects instead of copying setup lines.
//
//   const stage = startStreet({ streets, families, streetIndex: 14 });
//   stage.until(() => stage.present(CHARGER_KIND));      // updates until it is true (null when it never is)
//
//   const stage = startCast({ families, cast: [{ preset: CHARGER_PRESET, x: 300 }] });
//   stage.update(80);                                     // plays 80 updates
import { unitMotion } from '../../dist/playfield/motion.js';
import { game as createGame } from '../../dist/game/game.js';
import { GameParameters } from '../../dist/parameters.js';
import { bringIn, emptyStreet, statesOf } from './street-units.mjs';

const DEFAULT_LIMIT = 600;

class PlayedStage {
  constructor(game) {
    this.game = game;
    this.updates = 0;
    this.motion = unitMotion(game.playfield.units, game.playfield.camera);
    /** Set by startStreet: the street's encounter is advanced before each update. */
    this.streetPlaying = false;
  }

  /** The records of everyone in the street, in the order they came in: the player first, then the cast. */
  get states() {
    return statesOf(this.game);
  }

  /** The player's record; it stays when he is gone. */
  get player() {
    return this.game.playfield.units.player;
  }

  /** The records in the street whose kind is `kind`. */
  withKind(kind) {
    return this.states.filter((entity) => entity.role === kind);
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
    this.game.playfield.units.unitOf(this.first(kind)).requestImpact(impact);
  }

  /** Time the first `kind` out, as a street's `triggerEnemyTimeouts` does: it plays its timeout response. */
  timeout(kind) {
    this.first(kind).timeout.passed = true;
  }

  /** Play `count` updates in the game's order: encounter, actions, geometry, sprite frames. */
  update(count = 1) {
    for (let n = 0; n < count; n++) {
      if (this.streetPlaying) {
        this.game.playfield.units.advanceTimeouts();
        this.game.playfield.encounter.advance();
      }

      this.game.playfield.units.prepareActions();
      this.game.playfield.units.advanceAnimations();
      this.game.playfield.units.unitsMovedSincePicture = true;
      this.motion.update();
      this.game.playfield.units.showSelectedPoses();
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

/** `talk` adds game options, such as what the small talk needs. */
function newGame({ streets, families, random, streetIndex, speaker, talk }) {
  const game = createGame({
    randomInteger: random ?? (() => 0),
    streets,
    families,
    speaker,
    ...talk,
  });

  game.startSession(game.newGame(streetIndex));
  emptyStreet(game);

  return game;
}

/** Enter `streetIndex` at `checkpoint` with one player; its scenario spawns the cast as the street plays. */
export function startStreet({ streets, families, streetIndex, checkpoint = 0, random, speaker }) {
  const game = newGame({ streets, families, random, streetIndex, speaker });

  game.session.active.checkpoint = checkpoint;
  game.loadStreet();
  const stage = new PlayedStage(game);

  stage.streetPlaying = true;

  return stage;
}

/**
 * A player at `playerX` and the given enemies, with no street: `cast` lists `{ preset, x? }` in the order
 * they come in after him (so the last of them plays first). One with an `x` stands and is seen there.
 */
export function startCast({
  streets,
  families,
  cast,
  playerX = 100,
  streetIndex = 0,
  random,
  speaker,
  talk,
}) {
  if (cast.length > GameParameters.street.mostOthers) {
    throw new RangeError(
      `A street holds the player and ${GameParameters.street.mostOthers} others at once`,
    );
  }

  const game = newGame({ streets, families, random, streetIndex, speaker, talk });

  bringIn(game, 'player', { at: playerX });

  for (const { preset, x } of cast) {
    bringIn(game, preset, { at: x });
  }

  return new PlayedStage(game);
}
