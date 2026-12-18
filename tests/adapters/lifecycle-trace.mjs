// Watches an actor lifecycle from outside: which actor methods run, in what order, and which scripts
// tick and are cancelled, update by update. The watched names are the surface families and the engine
// call (the actor's verbs and the cycle's entry points), so the trace holds while the class that
// implements them is reorganised; a script is named by the order it was first seen in.
import { UnitScript } from '../../dist/units/unit-script.js';
import { Encounter } from '../../dist/streets/engine/encounter.js';
import { unitRecord } from './unit-record.mjs';
import { namesOf } from './street-units.mjs';

/** The actor methods the engine and the families call, by their current names. A name an actor lacks is skipped. */
const WATCHED = [
  'advance',
  'refresh',
  'resume',
  'remove',
  'presentFrame',
  'beginBehavior',
  'beforeFrame',
  'react',
  'stopReaction',
  'setAsideAction',
  'saveFixedAction',
  'requestSignal',
  'requestImpact',
  'dispose',
  'face',
  'nudge',
  'launch',
  'strike',
  'broadcast',
  'sound',
  'changeSize',
  'loseStamina',
  'award',
];

/**
 * Starts watching a played stage: everyone in the street now and whoever comes in later. `events`
 * collects what happened since the last `takeEvents`, each call under the name of its unit (`namesOf`:
 * 'player', 'unit 1'…); `stop` puts everything back.
 */
export function watchLifecycle(stage) {
  const { units } = stage.game;
  const admit = units.admit;
  const name = namesOf(units);
  // The two engines that run scripts: an actor's action and the street's encounter.
  const engines = [UnitScript, Encounter].map((engine) => ({
    engine,
    tick: engine.prototype.tick,
    cancel: engine.prototype.cancel,
  }));
  const scriptIds = new Map();
  let events = [];

  const idOf = (script) => {
    if (!scriptIds.has(script)) {
      scriptIds.set(script, scriptIds.size);
    }

    return scriptIds.get(script);
  };

  for (const { engine, tick, cancel } of engines) {
    engine.prototype.tick = function (...args) {
      const before = this.status;
      const result = tick.apply(this, args);

      events.push(`script${idOf(this)}.tick ${before}>${this.status}`);

      return result;
    };

    engine.prototype.cancel = function (...args) {
      const before = this.status;
      const result = cancel.apply(this, args);

      events.push(`script${idOf(this)}.cancel ${before}>${this.status}`);

      return result;
    };
  }

  const watch = (unit) => {
    const who = name(unit.state);

    for (const method of WATCHED) {
      const original = unit[method];

      if (typeof original === 'function') {
        unit[method] = function (...args) {
          events.push(`${who}.${method}`);

          return original.apply(this, args);
        };
      }
    }
  };

  for (const unit of units.present()) {
    watch(unit);
  }

  units.admit = function (state) {
    const unit = admit.call(this, state);

    watch(unit);

    return unit;
  };

  return {
    takeEvents() {
      const taken = events;

      events = [];

      return taken;
    },
    stop() {
      for (const { engine, tick, cancel } of engines) {
        engine.prototype.tick = tick;
        engine.prototype.cancel = cancel;
      }

      // The watch was the units' own; without it the class's method shows again.
      delete units.admit;
    },
  };
}

/** One unit's record as the game holds it, as one line; `name` says how it names another unit (`namesOf`). */
export function entityRow(entity, name) {
  return JSON.stringify(unitRecord(entity, name));
}
