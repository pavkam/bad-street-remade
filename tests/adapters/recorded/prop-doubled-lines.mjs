// The recordings held one flag on the renderer for the line count of every prop: the session's setup and
// a prop's arrival set it, a flying prop's action cleared it. The game keeps it per entity
// (`doubledLines`). Importing this adapter plays the flag again where the recordings read it: the setup
// and the arrival of a prop-sized actor set it on the renderer (it starts false).
import { EntityAssets } from '../../../dist/game/entities/assets.js';
import { ActorSize } from '../../../dist/game/entities/street-room.js';
import { SceneRenderer } from '../../../dist/game/rendering/scene/renderer.js';
import { SceneSetup } from '../../../dist/game/rendering/scene/setup.js';

SceneRenderer.prototype.propDoubledLines = false;

/** The renderer's state before the first scene: the prop's line count. */
SceneSetup.prototype.resetSceneRendererState = function resetSceneRendererState() {
  this.game.renderer.propDoubledLines = true;
};

const initialize = EntityAssets.prototype.initializeEntityFromDescriptor;

EntityAssets.prototype.initializeEntityFromDescriptor = function initializeAndNoteLines(...args) {
  const result = initialize.apply(this, args);

  if (result === 'spawned' && args[0].standing?.size === ActorSize.Prop) {
    this.renderer.propDoubledLines = true;
  }

  return result;
};
