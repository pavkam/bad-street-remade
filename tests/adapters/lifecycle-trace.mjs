// Watches an actor lifecycle from outside: which actor methods run, in what order, and which scripts
// tick and are cancelled, update by update. The watched names are the surface families and the engine
// call (the actor's verbs and the cycle's entry points), so the trace holds while the class that
// implements them is reorganised; a script is named by the order it was first seen in.
import { UnitScript } from '../../dist/units/unit-script.js';
import { UnitKind } from '../../dist/units/kinds.js';
import { Encounter } from '../../dist/streets/encounter.js';
import { recordedEntity } from './recorded/recorded-entity.mjs';

/** The names the pin recorded for actor methods that have since been renamed. */
const RECORDED_NAMES = {
  strike: 'interact',
  launch: 'spawn',
  loseStamina: 'hurt',
  setAsideAction: 'saveCurrentAction',
  changeSize: 'replaceAsset',
};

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

/** The entity fields a row records, by their recorded names (see recorded-entity.mjs). */
const FIELDS = [
  'role',
  'x',
  'y',
  'facing',
  'direction',
  'actionMode',
  'actionLockTicks',
  'frameSelector',
  'frameDuration',
  'frameDurationCopy',
  'health',
  'linkedSlot',
  'linkedState',
  'targetSlot',
  'side',
  'assetVariant',
  'previousAssetVariant',
  'animationFrame',
  'horizontalDelta',
  'timeoutTrigger',
  'boundaryMode',
  'motionPhase',
  'motionRate',
];

/** What is thrown straight ahead. */
const STRAIGHT_FLIERS = new Set([UnitKind.GrannyPurse, UnitKind.InvisibleProjectile]);

/**
 * Starts watching a played stage. `events` collects what happened since the last `takeEvents`;
 * `stop` puts everything back.
 */
export function watchLifecycle(stage) {
  const { units } = stage.game;
  const create = units.create;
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

  units.create = function (slot) {
    const actor = create.call(this, slot);

    if (!wrapped.has(actor)) {
      wrapped.add(actor);

      for (const name of WATCHED) {
        const method = actor[name];

        if (typeof method === 'function') {
          actor[name] = function (...args) {
            // A thing thrown straight ahead asked for silence before it went.
            if (name === 'remove' && STRAIGHT_FLIERS.has(actor.state.role)) {
              events.push(`${slot}.sound`);
            }

            events.push(`${slot}.${RECORDED_NAMES[name] ?? name}`);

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

      units.create = create;
    },
  };
}

/** One slot's recorded fields, in order, as one line. */
export function entityRow(entity) {
  const recorded = recordedEntity(entity);

  return FIELDS.map((field) => {
    // A field that is missing (renamed or removed) must fail here, not read as an empty value.
    if (!(field in recorded)) {
      throw new RangeError(`The recorded entity has no field ${field}`);
    }

    return recorded[field];
  }).join(',');
}
