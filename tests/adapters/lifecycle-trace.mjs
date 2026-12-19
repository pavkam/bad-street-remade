// Record the order of unit methods, script ticks and cancellations on each update.
// Number scripts in the order they are first observed.
import { activeEncounter } from './engine-views.mjs';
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
  const engines = new Map();
  const restore = [];
  const scriptIds = new Map();
  let events = [];

  const idOf = (script) => {
    if (!scriptIds.has(script)) {
      scriptIds.set(script, scriptIds.size);
    }

    return scriptIds.get(script);
  };

  function watchScript(engine) {
    if (!engine || engines.has(engine)) {
      return;
    }

    const { tick, cancel } = engine;

    engines.set(engine, { tick, cancel });
    engine.tick = function (...args) {
      const before = this.status;
      const result = tick.apply(this, args);

      events.push(`script${idOf(this)}.tick ${before}>${this.status}`);

      return result;
    };

    engine.cancel = function (...args) {
      const before = this.status;
      const result = cancel.apply(this, args);

      events.push(`script${idOf(this)}.cancel ${before}>${this.status}`);

      return result;
    };
  }

  watchScript(activeEncounter(stage.game.stage));

  const watch = (unit) => {
    // Every restart owns a new generator, including replacements during a tick.
    const { script } = unit;
    const start = script.start;

    watchScript(script.sequence);
    restore.push(() => {
      script.start = start;
    });
    script.start = () => {
      start();
      watchScript(script.sequence);
    };

    const who = name(unit.state);

    for (const method of WATCHED) {
      const original = unit[method];

      if (typeof original === 'function') {
        restore.push(() => {
          unit[method] = original;
        });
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
      for (const [engine, { tick, cancel }] of engines) {
        engine.tick = tick;
        engine.cancel = cancel;
      }

      for (const reset of restore) {
        reset();
      }

      units.admit = admit;
    },
  };
}

/** One unit's record as the game holds it, as one line; `name` says how it names another unit (`namesOf`). */
export function entityRow(entity, name) {
  return JSON.stringify(unitRecord(entity, name));
}
