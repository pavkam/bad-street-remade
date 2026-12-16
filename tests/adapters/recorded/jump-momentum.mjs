// The jump momentum is a field of the player actor now. The pins recorded it as a value shared by
// the game that the stage start zeroed, and that went on decaying after the player was gone: the
// actor that held it last goes on decaying it the same way (the scheduler asks the slot's actor),
// and this zeroes it where the original's stage start did, for the recordings (nobody reads it).
import { PlayerActor } from '../../../dist/game/actors/player/actor.js';
import { ActorRoster } from '../../../dist/game/actors/registry.js';
import { SceneSetup } from '../../../dist/game/rendering/scene/setup.js';

const rosters = new WeakMap();

for (const name of ['get', 'of', 'create', 'release', 'clear']) {
  const original = ActorRoster.prototype[name];

  ActorRoster.prototype[name] = function noted(...args) {
    rosters.set(this.game.entities, this);

    return original.apply(this, args);
  };
}

const clear = SceneSetup.prototype.clearActorAndArtworkOwners;

SceneSetup.prototype.clearActorAndArtworkOwners = function zeroed() {
  clear.call(this);
  const player = rosters.get(this.game.entities)?.get(0);

  if (player instanceof PlayerActor) {
    player.jumpMomentum = 0;
  }
};

/** The momentum the recordings hold, from the pool of the game. */
export function recordedJumpMomentum(pool) {
  const player = rosters.get(pool)?.get(0);

  return player instanceof PlayerActor ? player.jumpMomentum : 0;
}
