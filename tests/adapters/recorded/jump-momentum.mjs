// The jump momentum is a field of the player actor now, and only a player in play decays it. The
// pins recorded it as a value shared by the game that the stage start zeroed and that went on
// decaying after the player was gone (nobody reads it then): this lets the actor that held it last
// go on decaying it, and zeroes it where the original's stage start did, for the recordings.
import { PlayerActor } from '../../../dist/units/player/player.js';
import { ActorRoster } from '../../../dist/streets/playfield/roster.js';
import { Playfield } from '../../../dist/streets/playfield/playfield.js';
import { GameParameters } from '../../../dist/parameters.js';
import { Game } from '../../../dist/game.js';

const rosters = new WeakMap();

for (const name of ['get', 'of', 'create', 'release', 'clear']) {
  const original = ActorRoster.prototype[name];

  ActorRoster.prototype[name] = function noted(...args) {
    rosters.set(this.game.slots, this);

    return original.apply(this, args);
  };
}

const advance = Playfield.prototype.advanceAnimations;

Playfield.prototype.advanceAnimations = function decaying(services) {
  advance.call(this, services);
  const player = this.actors.get(0);

  if (player instanceof PlayerActor && player.state.role === undefined) {
    const { momentumDecay } = GameParameters.jump;
    const fast = this.options.street().fastMomentum;

    player.loseJumpMomentum(fast ? momentumDecay.fast : momentumDecay.normal);
  }
};

const begin = Game.prototype.beginScreen;

Game.prototype.beginScreen = function zeroed() {
  begin.call(this);
  const player = rosters.get(this.slots)?.get(0);

  if (player instanceof PlayerActor) {
    player.jumpMomentum = 0;
  }
};

/** The momentum the recordings hold, from the pool of the game. */
export function recordedJumpMomentum(pool) {
  const player = rosters.get(pool)?.get(0);

  return player instanceof PlayerActor ? player.jumpMomentum : 0;
}
