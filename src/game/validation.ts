import { validateFont } from '../rendering/validation.js';
import type { GameEnvironment, GameOptions } from './index.js';
import type { Session } from '../session/index.js';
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
function validateOptions(options: GameOptions): void {
  const { streets, families, randomInteger, artwork, font } = options;

  if (streets !== undefined) {
    validateArray(streets, 'streets');

    if (streets.length === 0) {
      throw new RangeError('A game needs at least one street');
    }

    const ids = new Set<number>();

    for (const street of streets) {
      validateObject(street, 'street');
      validateInteger(street.id, 'street.id', 1);

      if (ids.has(street.id)) {
        throw new RangeError(`Duplicate street id ${String(street.id)}`);
      }

      ids.add(street.id);
    }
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

/** A host is optional for isolated components. A supplied host must be able to run the loop. */
export function validateGame(options: GameOptions, host?: GameEnvironment): void {
  validateObject(options, 'options');
  validateOptions(options);

  if (host === undefined) {
    return;
  }

  validateObject(host, 'host');
  validateOptions(host);
  validateObject(host.speaker, 'host.speaker');
  validateObject(host.clock, 'host.clock');
  validateMethods(host.clock, 'host.clock', 'readTick', 'waitForNextTick');
  validateMethods(host, 'host', 'render', 'waitMilliseconds', 'yieldInput');

  if (host.onBoundary !== undefined) {
    validateMethods(host, 'host', 'onBoundary');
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
