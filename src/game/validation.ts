import { validateFont, validateSize } from '../rendering/validation.js';
import type { GameOptions, Session } from './index.js';
import {
  ok,
  type RandomInteger,
  validateArray,
  validateInteger,
  validateMethods,
  validateObject,
} from '../utils.js';

/** Check caller-supplied configuration before building components or drawing random numbers. */
export function validateGame(options: GameOptions): void {
  validateObject(options, 'options');
  const { streets, families, randomInteger, artwork, font, clock, renderer } = options;

  if (clock !== undefined) {
    validateMethods(clock, 'clock', 'readTick', 'waitForNextTick', 'waitMilliseconds');

    if (clock.readMilliseconds !== undefined) {
      validateMethods(clock, 'clock', 'readMilliseconds');
    }
  }

  if (renderer !== undefined) {
    validateMethods(renderer, 'renderer', 'render');

    if (renderer.resolution !== undefined) {
      validateSize(renderer.resolution);
    }
  }

  if (options.onBoundary !== undefined) {
    validateMethods(options, 'options', 'onBoundary');
  }

  if (streets !== undefined) {
    validateArray(streets, 'streets');

    if (streets.length === 0) {
      throw new RangeError('A game needs at least one street');
    }

    for (const street of streets) {
      validateObject(street, 'street');
      validateMethods(street, 'street', 'restartAt', 'secondsFrom', 'columnAt', 'percentOf');
    }
  }

  if (options.nextStreetIndex !== undefined && typeof options.nextStreetIndex !== 'function') {
    throw new TypeError('nextStreetIndex must be a function');
  }

  if (families !== undefined) {
    validateArray(families, 'families');

    for (const family of families) {
      validateObject(family, 'family');
      validateObject(family.kinds, 'family.kinds');
      validateObject(family.spawns, 'family.spawns');
    }
  }

  if (randomInteger !== undefined && typeof randomInteger !== 'function') {
    throw new TypeError('Random integer source must be a function');
  }

  if (font !== undefined) {
    validateFont(font);
  }

  if (artwork !== undefined) {
    validateObject(artwork, 'artwork');
    validateMethods(artwork.sprites, 'artwork.sprites', 'get');

    if (artwork.hud !== undefined) {
      validateMethods(artwork.hud, 'artwork.hud', 'get');
    }

    if (artwork.panoramas !== undefined) {
      validateMethods(artwork.panoramas, 'artwork.panoramas', 'get');
    }
  }
}

/** Reject an invalid handoff before replacing the current session or resetting the HUD. */
export function validateSession(session: Session): void {
  validateObject(session, 'session');

  const players: readonly unknown[] = session.players;

  validateArray(players, 'players');

  if (
    players.length !== 2 ||
    !players.includes(session.active) ||
    !players.includes(session.alternate) ||
    session.active === session.alternate
  ) {
    throw new TypeError('Session needs two distinct player records');
  }

  validateObject(session.active, 'session.active');
  validateObject(session.alternate, 'session.alternate');
  validateMethods(session, 'session', 'readButtons', 'passClockFrame', 'award', 'passTurn');
}

/** Check an injected draw at the point of use so validation never consumes an extra draw. */
export function checkedRandom(source: RandomInteger): RandomInteger {
  return (limit) => {
    validateInteger(limit, 'limit', 1);

    const value = source(limit);

    ok(Number.isSafeInteger(value) && value >= 0 && value < limit, 'Random draw outside its bound');

    return value;
  };
}
