// Watches an actor lifecycle from outside: which actor methods run, in what order, and which scripts
// tick and are cancelled, update by update. The watched names are the surface families and the engine
// call (the actor's verbs and the cycle's entry points), so the trace holds while the class that
// implements them is reorganised; a script is named by the order it was first seen in.
import { UnitScript } from '../../dist/units/unit-script.js';
import { Encounter } from '../../dist/streets/encounter.js';
import { unitRecord } from './unit-record.mjs';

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
 * Starts watching a played stage. `events` collects what happened since the last `takeEvents`;
 * `stop` puts everything back.
 */
export function watchLifecycle(stage) {
  const { units } = stage.game;
  const make = units.of;
  // The two engines that run scripts: an actor's action and the street's encounter.
  const engines = [UnitScript, Encounter].map((engine) => ({
    engine,
    tick: engine.prototype.tick,
    cancel: engine.prototype.cancel,
  }));
  const scriptIds = new Map();
  const wrapped = new WeakSet();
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

  units.of = function (record) {
    const actor = make.call(this, record);
    const slot = record.index;

    if (!wrapped.has(actor)) {
      wrapped.add(actor);

      for (const name of WATCHED) {
        const method = actor[name];

        if (typeof method === 'function') {
          actor[name] = function (...args) {
            events.push(`${slot}.${name}`);

            return method.apply(this, args);
          };
        }
      }
    }

    return actor;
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

      units.of = make;
    },
  };
}

/** One slot as the game holds it, as one line. */
export function entityRow(entity) {
  return JSON.stringify(unitRecord(entity));
}
