// The jump momentum is a field of the player actor now, and only a player in play decays it. The
// pins recorded it as a value shared by the game that the stage start zeroed and that went on
// decaying after the player was gone (nobody reads it then): this lets the actor that held it last
// go on decaying it, and zeroes it where the original's stage start did, for the recordings.
import { PlayerActor } from '../../../dist/game/actors/player/actor.js';
import { ActorRoster } from '../../../dist/game/actors/registry.js';
import { ActorScheduler } from '../../../dist/game/actors/scheduler.js';
import { GameParameters } from '../../../dist/game/parameters.js';
import { SceneRenderer } from '../../../dist/game/rendering/scene/renderer.js';
import { streetById } from '../../../dist/game/streets/street.js';

const rosters = new WeakMap();

for (const name of ['get', 'of', 'create', 'release', 'clear']) {
  const original = ActorRoster.prototype[name];

  ActorRoster.prototype[name] = function noted(...args) {
    rosters.set(this.game.entities, this);

    return original.apply(this, args);
  };
}

const advance = ActorScheduler.prototype.advanceEntityActionFrames;

ActorScheduler.prototype.advanceEntityActionFrames = function decaying(services) {
  advance.call(this, services);
  const player = this.game.actors.get(0);

  if (player instanceof PlayerActor && player.state.role === undefined) {
    const { momentumDecay } = GameParameters.jump;
    const fast = streetById(this.game.streets, this.game.session.active.streetId).fastMomentum;

    player.loseJumpMomentum(fast ? momentumDecay.fast : momentumDecay.normal);
  }
};

const begin = SceneRenderer.prototype.beginScreen;

SceneRenderer.prototype.beginScreen = function zeroed(color) {
  begin.call(this, color);
  const player = rosters.get(this.parts.entities)?.get(0);

  if (player instanceof PlayerActor) {
    player.jumpMomentum = 0;
  }
};

/** The momentum the recordings hold, from the pool of the game. */
export function recordedJumpMomentum(pool) {
  const player = rosters.get(pool)?.get(0);

  return player instanceof PlayerActor ? player.jumpMomentum : 0;
}
