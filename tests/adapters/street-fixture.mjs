import { game as createGame } from '../../dist/game/game.js';
import { PLACES } from '../../dist/geometry.js';
import { emptyStreet, othersOf } from './street-units.mjs';

export function scheduleFixture(variant, checkpoint, scenario) {
  const game = createGame({ randomInteger: () => 0 });

  emptyStreet(game);
  game.session.active.streetIndex = variant - 1;
  game.session.active.checkpoint = checkpoint;

  game.loadStreet();
  let stalled = false;
  let tick = 0;
  let allocations = 0;
  const { playfield } = game;
  const { units } = playfield;
  const enter = playfield.enter.bind(playfield);
  const allocate = playfield.spawn.bind(playfield);

  // A unit waits when the street is full or its space is occupied.
  playfield.enter = (spawn, behavior) => {
    // Force short stalls even in waves whose mix of sizes never fills the street.
    const forced = scenario === 'backpressure' && tick % 37 < 3;

    if (forced || units.countPlaced() >= PLACES.length || !units.hasPlaceFor(spawn.role)) {
      stalled = true;
    }

    return forced ? 'retry' : enter(spawn, behavior);
  };

  playfield.spawn = (spawn, behavior) => {
    allocations++;
    let result;

    // Both outcomes are meaningful: accepted can be true without creating an actor.
    if (scenario === 'allocation-results' && allocations % 7 <= 1) {
      result = allocations % 2 === 0 ? 'dropped' : 'retry';
    } else {
      result = allocate(spawn, behavior);
    }

    return result;
  };

  function removeOpponents() {
    for (const actor of othersOf(game)) {
      units.leave(actor);
    }
  }

  return {
    game,
    get stalled() {
      return stalled;
    },
    advance(frame) {
      tick = frame;
      const column = Math.min(game.street.columns, Math.floor(frame / 3));

      game.playfield.camera.worldColumn = column;

      if (frame % (scenario === 'backpressure' ? 37 : 11) === 0) {
        removeOpponents();
      }

      units.advanceTimeouts();
      game.playfield.encounter.advance();
    },
  };
}
