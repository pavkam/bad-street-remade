import assert from 'node:assert/strict';
import test from 'node:test';
import { actorSpawns } from './adapters/shipped.mjs';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { runSession } from './adapters/street-game-fixture.mjs';
import { framesPresented } from './adapters/engine-views.mjs';

for (const graphics of ['cga', 'ega']) {
  for (const [preset, descriptor] of Object.entries(actorSpawns)) {
    if (Object.values(actorSpawns).find(({ role }) => role === descriptor.role) !== descriptor) {
      continue;
    }

    test(`${graphics}: actor ${descriptor.role} spawns and presents a frame in the controller`, async () => {
      let frame = 0;
      let actor;

      await runSession(graphics, (name, game) => {
        if (name === 'menu.ready') {
          game.keyboard.press('Digit4', '4');
        }

        if (name !== 'stage.frame.after') {
          return;
        }

        frame++;
        const state = game.components;
        const player = state.entities.player.slot;

        if (frame === 10) {
          if (preset === SpawnPreset.Player) {
            actor = state.actors.get(player);
          } else {
            for (const [slot, entity] of state.entities.items.entries()) {
              if (slot === player || entity.role === undefined) {
                continue;
              }

              state.entityAssets.releaseEntityAssetStorage(state.entities.slot(slot));
              entity.role = undefined;
              entity.artwork = undefined;
              state.actors.release(slot);
            }

            const free = state.entities.findFreeEntitySlot();

            assert.ok(free.found);
            assert.ok(
              state.entityAssets.initializeEntityFromDescriptor(
                state.entities.slot(free.slot),
                preset,
              ).initialized,
            );
            actor = state.actors.get(free.slot);
          }

          assert.equal(actor.state.role, descriptor.role);
        }

        assert.ok(frame < 60, 'requested actor never presented a frame');

        return actor && framesPresented(actor) > 0;
      });
    });
  }
}
