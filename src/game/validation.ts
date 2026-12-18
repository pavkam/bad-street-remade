import { validateFont } from '../rendering/validation.js';
import type { GameOptions, Session } from './index.js';
import {
  ok,
  type RandomInteger,
  validateArray,
  validateInteger,
  validateObject,
} from '../utils.js';

function validateMethods<T extends object>(value: T, name: string, ...methods: (keyof T)[]): void {
  for (const method of methods) {
    if (typeof value[method] !== 'function') {
      throw new TypeError(`${name} must implement ${String(method)}()`);
    }
  }
}

/** Check caller-supplied configuration before building components or drawing random numbers. */
export function validateGame(options: GameOptions): void {
  validateObject(options, 'options');
  const { streets, families, randomInteger, artwork, font, clock, renderer } = options;

  if (clock !== undefined) {
    validateObject(clock, 'clock');
    validateMethods(clock, 'clock', 'readTick', 'waitForNextTick', 'waitMilliseconds');

    if (clock.readMilliseconds !== undefined) {
      validateMethods(clock, 'clock', 'readMilliseconds');
    }
  }

  if (renderer !== undefined) {
    validateObject(renderer, 'renderer');
    validateMethods(renderer, 'renderer', 'render');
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
    validateObject(artwork.sprites, 'artwork.sprites');
    validateMethods(artwork.sprites, 'artwork.sprites', 'get');

    if (artwork.hud !== undefined) {
      validateObject(artwork.hud, 'artwork.hud');
      validateMethods(artwork.hud, 'artwork.hud', 'get');
    }

    if (artwork.panoramas !== undefined) {
      validateObject(artwork.panoramas, 'artwork.panoramas');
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
