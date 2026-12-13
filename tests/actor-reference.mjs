import { legacySpawnCommand } from './actor-intent-fixture.mjs';
import { createOriginalRendererScratch } from '../tools/verification/data-codecs/renderer-scratch.mjs';
import * as originalWorkspace from '../.analysis/test-data-codecs/actors-workspace-reference.js';
import { readFileSync } from 'node:fs';
import { EntityActionScripts } from '../.analysis/test-data-codecs/actors-action-reference.js';
import { EntityActionFrames } from '../.analysis/test-data-codecs/actors-action-frames-reference.js';
import { EntityCommands } from '../.analysis/test-data-codecs/actors-commands-reference.js';
import { CallbackBindings } from '../.analysis/test-data-codecs/actors-callback-bindings-reference.js';
import { EntityCallbacks } from '../.analysis/test-data-codecs/actors-behavior-reference.js';
import { EntityAssets } from '../.analysis/test-data-codecs/actors-assets-reference.js';
import { EntityGeometry } from '../.analysis/test-data-codecs/actors-geometry-reference.js';
import { EntityMotion } from '../.analysis/test-data-codecs/actors-motion-reference.js';
import { SceneSetup } from '../.analysis/test-data-codecs/actors-scene-setup-reference.js';

const profiles = JSON.parse(readFileSync('tools/verification/actors/actor-profiles.json'));
const defaults = JSON.parse(readFileSync('tools/verification/actors/actor-defaults.json'));

/** Install the frozen actor implementation only in comparison/probe fixtures. */
export function installReferenceActors(game) {
  Object.assign(game.renderer.workspace, createOriginalRendererScratch());

  for (const [name, reset] of Object.entries(originalWorkspace)) {
    game[name] = reset.bind(game);
  }

  game.definitions = {
    ...game.definitions,
    descriptors: game.definitions.descriptors.map((entry, index) => ({
      ...entry,
      baseCommand: entry.timeoutTicks ?? entry.baseCommand,
      actionSet: entry.actionSet ?? profiles.descriptors[index]?.actionSet,
    })),
  };

  for (const [index, item] of game.entities.items.entries()) {
    Object.assign(item, structuredClone(defaults.items[index]));
  }

  Object.assign(game.entities, structuredClone(defaults.globals));
  Object.defineProperty(game.entities, 'callbackProgressCounter', {
    configurable: true,
    get: () => game.entities.jumpMomentum,
    set: (value) => {
      game.entities.jumpMomentum = value;
    },
  });

  for (const actor of game.entities.items) {
    Object.defineProperty(actor, 'callbackMode', {
      configurable: true,
      get: () => actor.boundaryMode,
      set: (value) => {
        actor.boundaryMode = value;
      },
    });
  }

  game.actionScripts = new EntityActionScripts(game);
  game.actionFrames = new EntityActionFrames(game);
  game.commands = new EntityCommands(game);
  game.callbackBindings = new CallbackBindings(game);
  game.callbacks = new EntityCallbacks(game);
  game.entityAssets = new EntityAssets(game);
  const allocate = game.entityAssets.initializeEntityFromDescriptor.bind(game.entityAssets);

  game.entityAssets.initializeEntityFromDescriptor = (slot, preset, behavior) =>
    allocate(slot, preset, legacySpawnCommand(preset, behavior));
  game.actors.prepareActions = () => game.commands.updateEntityRequestedActions();
  game.geometry = new EntityGeometry(game);
  game.motion = new EntityMotion(game);
  // Freeze scene behavior without discarding the independently migrated opening artwork state.
  const scenes = game.scenes;

  game.scenes = Object.assign(new SceneSetup(game), scenes, {
    initializeTitleArtwork: scenes.initializeTitleArtwork,
  });
  game.scenes.resetStageAttackProgress = () => game.scenes.loadStageActionLookup();
}

/** Controller services close over a scheduler, so comparison games receive fresh frozen services. */
export function installReferenceActorGame(game) {
  installReferenceActors(game.components);
  game.actions = game.components.actionFrames.createEntityActionServices({
    controls: game.keyboard,
    redrawLives: () => game.components.hud.drawActivePlayerLives(game.invalidateTiles),
  });
}
