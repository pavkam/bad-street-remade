// The recordings held one flag on the renderer for the line count of every prop: the session's setup and
// a prop's arrival set it, a flying prop's action cleared it. The game keeps it per entity
// (`doubledLines`). Importing this adapter plays the flag again where the recordings read it: the setup
// and the arrival of a prop-sized actor set it on the game's entities (it starts false).
import { ActorSpawner } from '../../../dist/game/actors/spawner.js';
import { EntityPool } from '../../../dist/game/entities/pool.js';
import { ActorSize } from '../../../dist/game/entities/street-room.js';

EntityPool.prototype.propDoubledLines = false;

const initialize = ActorSpawner.prototype.spawn;

ActorSpawner.prototype.spawn = function initializeAndNoteLines(...args) {
  const result = initialize.apply(this, args);

  if (result === 'spawned' && args[0].standing?.size === ActorSize.Prop) {
    this.entities.propDoubledLines = true;
  }

  return result;
};
