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
    validateArray(streets, 'Streets');

    if (streets.length === 0) {
      throw new RangeError('A game needs at least one street');
    }

    const ids = new Set<number>();

    for (const street of streets) {
      validateObject(street, 'Street');
      validateInteger(street.id, 'Street id', 1);

      if (ids.has(street.id)) {
        throw new RangeError(`Duplicate street id ${String(street.id)}`);
      }

      ids.add(street.id);
    }
  }

  if (families !== undefined) {
    validateArray(families, 'Unit families');

    for (const family of families) {
      validateObject(family, 'Unit family');
      validateObject(family.kinds, 'Family kinds');
      validateObject(family.spawns, 'Family spawns');
    }
  }

  if (randomInteger !== undefined && typeof randomInteger !== 'function') {
    throw new TypeError('Random integer source must be a function');
  }

  if (font !== undefined && typeof font !== 'function') {
    throw new TypeError('Font must be a function');
  }

  if (artwork !== undefined) {
    validateObject(artwork, 'Artwork');
    validateObject(artwork.sprites, 'Sprite pictures');
    validateMethods(artwork.sprites, 'Sprite picture lookup', 'get');

    if (artwork.hud !== undefined) {
      validateObject(artwork.hud, 'HUD pictures');
      validateMethods(artwork.hud, 'HUD picture lookup', 'get');
    }

    if (artwork.panoramas !== undefined) {
      validateObject(artwork.panoramas, 'Panoramas');
      validateMethods(artwork.panoramas, 'Panorama lookup', 'get');
    }
  }
}

/** A host is optional for isolated components. A supplied host must be able to run the loop. */
export function validateGame(options: GameOptions, host?: GameEnvironment): void {
  validateObject(options, 'Game options');
  validateOptions(options);

  if (host === undefined) {
    return;
  }

  validateObject(host, 'Game host');
  validateOptions(host);
  validateObject(host.speaker, 'Game speaker');
  validateObject(host.clock, 'Game clock');
  validateMethods(host.clock, 'Clock', 'readTick', 'waitForNextTick');
  validateMethods(host, 'Host', 'present', 'waitMilliseconds', 'yieldInput');

  if (host.onBoundary !== undefined) {
    validateMethods(host, 'Host', 'onBoundary');
  }
}

/** Reject an invalid handoff before replacing the current session or resetting the HUD. */
export function validateSession(session: Session): void {
  validateObject(session, 'Session');
  const players: readonly unknown[] = session.players;

  validateArray(players, 'Session players');

  if (
    players.length !== 2 ||
    !players.includes(session.active) ||
    !players.includes(session.alternate) ||
    session.active === session.alternate
  ) {
    throw new TypeError('Session needs two distinct player records');
  }

  validateObject(session.active, 'Active player');
  validateObject(session.alternate, 'Alternate player');
  validateMethods(session, 'Session', 'readButtons', 'passClockFrame', 'award', 'passTurn');
}

/** Check an injected draw at the point of use so validation never consumes an extra draw. */
export function checkedRandom(source: RandomInteger): RandomInteger {
  return (limit) => {
    validateInteger(limit, 'Random bound', 1);
    const value = source(limit);

    ok(Number.isSafeInteger(value) && value >= 0 && value < limit, 'Random draw outside its bound');

    return value;
  };
}
