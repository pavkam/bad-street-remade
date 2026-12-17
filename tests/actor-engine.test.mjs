import assert from 'node:assert/strict';
import test from 'node:test';
import { actorSpawns } from './adapters/shipped.mjs';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';
import { runSession } from './adapters/street-game-fixture.mjs';
import { framesPresented } from './adapters/engine-views.mjs';

for (const [preset, descriptor] of Object.entries(actorSpawns)) {
  if (Object.values(actorSpawns).find(({ role }) => role === descriptor.role) !== descriptor) {
    continue;
  }

  test(`actor ${descriptor.role} spawns and presents a frame in the controller`, async () => {
    let frame = 0;
    let actor;

    await runSession((name, game) => {
      if (name === 'menu.ready') {
        game.keyboard.press('Digit3', '3');
      }

      if (name !== 'stage.frame.after') {
        return;
      }

      frame++;
      const state = game;
      const player = state.slots.player.index;

      if (frame === 10) {
        if (preset === SpawnPreset.Player) {
          actor = state.actors.get(player);
        } else {
          for (const [slot, entity] of state.slots.items.entries()) {
            if (slot === player || entity.role === undefined) {
              continue;
            }

            state.playfield.spawner.leaveRoom(state.slots.at(slot));
            entity.role = undefined;
            entity.standing = undefined;
            state.actors.release(slot);
          }

          const free = state.slots.highestFree();

          assert.ok(free);
          assert.ok(state.playfield.spawner.spawn(free, state.cast.spawns[preset]) === 'spawned');
          actor = state.actors.get(free.index);
        }

        assert.equal(actor.state.role, descriptor.role);
      }

      assert.ok(frame < 60, 'requested actor never presented a frame');

      return actor && framesPresented(actor) > 0;
    });
  });
}
