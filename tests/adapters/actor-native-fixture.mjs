// Shared by the unit action and transition tests (no JSON fixture): drives one unit class as the game does.
import { useMode } from './session-probe.mjs';
import { game as createGame } from '../../dist/game/game.js';
import { bringIn, emptyStreet } from './street-units.mjs';

/** Where the player stands and is seen, and where the unit beside him does. */
const PLAYER_X = 100;
const UNIT_X = 150;

/**
 * A street with the player and one unit of `preset` beside him: `player` and `unit` are the units
 * themselves (their records are `.state`). For the 'player' preset he is alone, and `unit` is the player.
 */
export function actorFixture(preset, random) {
  let randomCalls = 0;
  const game = createGame({
    randomInteger: random ?? ((limit) => (++randomCalls * 37) % limit),
  });

  useMode(game, 1);
  game.session.turn = 'first';
  game.session.active.streetIndex = 0;
  emptyStreet(game);
  const player = bringIn(game, 'player', { at: PLAYER_X });
  const unit = preset === 'player' ? player : bringIn(game, preset, { at: UNIT_X });
  const services = { leaveRoom: game.playfield.spawner.leaveRoom, redrawLives() {} };

  return { game, services, player, unit };
}
