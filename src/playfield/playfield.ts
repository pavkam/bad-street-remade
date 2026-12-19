import type { Cast } from '../units/cast.js';
import type { Image } from '../rendering/index.js';
import { PREFILL_COLUMNS } from '../geometry.js';
import { validateImage } from '../rendering/validation.js';
import { ok, validateBoolean, validateInteger, validateMethods, validateObject } from '../utils.js';
import { camera } from './camera.js';
import { streetScenery } from './drawing.js';
import type { Camera, Playfield, StreetProgress, StreetUnits, UnitSpawner } from './index.js';
import { unitMotion } from './motion.js';
import { unitSpawner } from './spawner.js';
import { streetUnits } from './street-units.js';

/** Own the street from its opening scroll to the final turn. The host paces and presents pictures. */
export function playfield(options: {
  kinds: Pick<Cast, 'unitClasses' | 'roles' | 'sheets'>;
  pictures: ReadonlyMap<string, Image>;
  replacements?: ReadonlyMap<string, Image> | undefined;
  fastMomentum: () => boolean;
  redrawLives: () => void;
  beginFrame: () => boolean;
  showImpact: (outgoing?: Image) => Promise<void>;
  present: (active: boolean, outgoing?: Image) => Promise<boolean>;
}): Playfield & {
  readonly units: StreetUnits;
  readonly spawner: UnitSpawner;
  readonly camera: Camera;
} {
  validateMethods(
    options,
    'options',
    'fastMomentum',
    'redrawLives',
    'beginFrame',
    'showImpact',
    'present',
  );
  const { kinds, pictures, replacements, fastMomentum, redrawLives } = options;

  validateObject(kinds, 'kinds');

  const units = streetUnits(kinds.unitClasses, fastMomentum);
  const spawner = unitSpawner(units, kinds);
  const view = camera();
  const scenery = streetScenery({ camera: view, units, pictures, replacements });
  const motion = unitMotion(units, view);
  const services = { redrawLives };
  let progress: StreetProgress | undefined;

  function animate(): void {
    units.advanceAnimations(services);
    units.showSelectedPoses();
    units.unitsMovedSincePicture = true;
  }

  async function moveAndPresent(active: boolean, outgoing?: Image): Promise<boolean> {
    if (!options.beginFrame()) {
      return false;
    }

    motion.scroll(progress?.scrolling ?? true);
    motion.update();

    if (view.shakeRequested) {
      await view.shake(() => options.showImpact(outgoing));
    }

    return options.present(active, outgoing);
  }

  return {
    units,
    spawner,
    camera: view,
    get entry() {
      return scenery.entry;
    },
    get entering() {
      return view.isEntering();
    },
    open(panorama, firstColumn, stage) {
      validateMethods(stage, 'stage', 'advanceEncounters', 'holdAtStreetEnd');
      validateBoolean(stage.scrolling, 'stage.scrolling');
      validateInteger(firstColumn, 'firstColumn', 0, Number.MAX_SAFE_INTEGER - PREFILL_COLUMNS);

      scenery.enter(panorama, firstColumn);
      progress = stage;
      units.clear();
      view.atRest();
      units.advanceTimeouts();
      progress.advanceEncounters();
      animate();
      view.beginPrefill(firstColumn);
    },
    async playTurn(check) {
      if (typeof check !== 'function') {
        throw new TypeError('check must be a function');
      }

      ok(progress, 'No street is open');
      ok(!view.isEntering(), 'The opening must finish before the first turn');
      progress.holdAtStreetEnd(view.worldColumn);
      view.followPlayer(units.player.x);
      units.advanceTimeouts();
      progress.advanceEncounters();

      const outcome = await check();

      if (outcome === 'continue' && (await moveAndPresent(true))) {
        animate();
        units.prepareActions();
      }

      return outcome;
    },
    async step(outgoing) {
      if (outgoing !== undefined) {
        validateImage(outgoing);
      }

      const opening = view.isEntering();

      if (opening) {
        ok(progress);
        progress.holdAtStreetEnd(view.worldColumn);
      }

      await moveAndPresent(false, outgoing);

      if (opening && !view.isEntering()) {
        view.stepUnits = 0;
      }
    },
    draw(target, outgoing) {
      scenery.draw(target, outgoing);
    },
    hide() {
      progress = undefined;
      units.empty();
      view.atRest();
      scenery.leave();
    },
    stop() {
      view.cancelShake();
      view.holdStreetEdge();

      for (const { state } of units.inPlay()) {
        state.motion.framesLeft = 0;
      }
    },
  };
}
