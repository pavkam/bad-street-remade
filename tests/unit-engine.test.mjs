import assert from 'node:assert/strict';
import test from 'node:test';
import { unitSpawns } from './adapters/shipped.mjs';
import { runSession } from './adapters/street-game-fixture.mjs';
import { framesPresented } from './adapters/engine-views.mjs';
import { bringIn } from './adapters/street-units.mjs';

for (const [preset, descriptor] of Object.entries(unitSpawns)) {
  if (Object.values(unitSpawns).find(({ role }) => role === descriptor.role) !== descriptor) {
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
      const { units } = game;

      if (frame === 10) {
        if (preset === 'player') {
          actor = units.unitOf(units.player);
        } else {
          // Everyone but the player leaves, so the street has room for any kind.
          for (const { state } of [...units.enemies()]) {
            game.playfield.spawner.leaveRoom(state);
            units.leave(state);
          }

          actor = bringIn(game, preset);
        }

        assert.equal(actor.state.role, descriptor.role);
      }

      assert.ok(frame < 60, 'requested actor never presented a frame');

      return actor && framesPresented(actor) > 0;
    });
  });
}
