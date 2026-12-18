import { GameParameters } from '../parameters.js';
import { advanceAnimation } from '../units/action-cycle.js';
import type { Cast } from '../units/cast.js';
import { Geometry } from '../units/geometry.js';
import type { UnitServices } from '../units/index.js';
import { PlayerUnit } from '../units/player/player.js';
import { ok, validateMethods, validateObject } from '../utils.js';
import type { Playfield, StreetShake } from './index.js';
import { unitMotion } from './motion.js';
import { unitSpawner } from './spawner.js';
import { streetUnits } from './street-units.js';

/** Assemble one live street. Its units, placement rules and motion share the same roster. */
export function playfield(options: {
  kinds: Pick<Cast, 'unitClasses' | 'roles' | 'sheets'>;
  fastMomentum: () => boolean;
  shake: StreetShake;
  redrawLives: () => void;
}): Playfield {
  validateMethods(options, 'options', 'fastMomentum', 'redrawLives');
  const { kinds, shake, fastMomentum, redrawLives } = options;

  validateObject(kinds, 'kinds');

  const units = streetUnits(kinds.unitClasses);
  const spawner = unitSpawner(units, kinds);
  const geometry = new Geometry();
  const motion = unitMotion(units, geometry, shake);
  const services = { leaveRoom: spawner.leaveRoom, redrawLives };

  function advanceAnimations(active: UnitServices = services): void {
    validateMethods(active, 'active', 'leaveRoom', 'redrawLives');

    for (const unit of units.inPlay()) {
      advanceAnimation(unit, active);
    }

    const player = units.unitOf(units.player);

    if (player instanceof PlayerUnit && player.state.role !== undefined) {
      const fast = fastMomentum();

      ok(typeof fast === 'boolean', 'Expected the street momentum flag');

      const { momentumDecay } = GameParameters.jump;

      player.loseJumpMomentum(fast ? momentumDecay.fast : momentumDecay.normal);
    }
  }

  return {
    units,
    spawner,
    geometry,
    motion,
    enter(spawn, behavior) {
      return spawner.enter(spawn, behavior);
    },
    advanceAnimations,
    act() {
      advanceAnimations();
      units.showSelectedPoses();
      units.unitsMovedSincePicture = true;
    },
    chooseActions: units.prepareActions,
    move: motion.update,
    scrollLeft: motion.scrollUnitsLeft,
    empty: units.empty,
    clear: units.clear,
    stopGliding() {
      for (const { state } of units.inPlay()) {
        state.motion.framesLeft = 0;
      }
    },
  };
}
