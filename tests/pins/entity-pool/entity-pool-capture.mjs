// Serves entity-pool-start.json: the pool of a newly built game, as the game holds it.
import { game as createGame } from '../../../dist/game/game.js';
import { poolRecord } from '../../adapters/unit-record.mjs';

export function captureEntityPool() {
  const game = createGame({ randomInteger: () => 0 });

  return JSON.parse(
    JSON.stringify(poolRecord(game.slots, game.cast.shared), (key, value) =>
      key === 'game' ? undefined : value,
    ),
  );
}
