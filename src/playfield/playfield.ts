import { PLAYER_KIND } from '../units/index.js';
import type { Cast } from './cast.js';
import type { UnitContext, UnitPlay } from '../units/index.js';
import { SpawnBehavior } from '../units/action.js';
import { jumpHeight } from '../units/player.js';
import type { Street } from '../streets/engine/index.js';
import type { Image } from '../rendering/index.js';
import { PLACES } from '../geometry.js';
import { STEP_MS } from '../timing.js';
import { GameParameters } from '../parameters.js';
import { validateImage } from '../rendering/validation.js';
import {
  ok,
  requiredNamed,
  validateBoolean,
  validateInteger,
  validateMethods,
  validateObject,
} from '../utils.js';
import { camera } from './camera.js';
import { chatter } from './chatter.js';
import { dirt } from './dirt.js';
import { broadcast, strike } from './combat.js';
import { streetScenery } from './drawing.js';
import { encounter } from './encounter.js';
import type { Playfield } from './index.js';
import { unitMotion } from './motion.js';
import { bring, changeSize, positionCompanion, validateSpawn } from './placement.js';
import { streetUnits } from './street-units.js';

/** Give one street its own camera, script and roster. The game decides when to run a turn. */
export function playfield(
  street: Street,
  options: {
    checkpoint: number;
    cast: Cast;
    replacements?: ReadonlyMap<string, Image> | undefined;
    orders: UnitContext['orders'];
    audio: UnitContext['audio'];
    forPlayer: UnitContext['forPlayer'];
    randomInteger: UnitContext['randomInteger'];
    /** The pictures and the random numbers of the small talk; without them nobody speaks up. */
    chatter?:
      | { pictures: ReadonlyMap<string, Image>; randomInteger: UnitContext['randomInteger'] }
      | undefined;
    award: UnitPlay['award'];
    reachCheckpoint: (index: number) => void;
    beginFrame: () => boolean;
    showImpact: (outgoing?: Image) => Promise<void>;
    present: (active: boolean, outgoing?: Image) => Promise<boolean>;
  },
  previous?: Playfield,
): Playfield {
  validateMethods(street, 'street', 'restartAt', 'columnAt');
  validateMethods(
    options,
    'options',
    'beginFrame',
    'showImpact',
    'present',
    'reachCheckpoint',
    'award',
    'randomInteger',
  );
  const { cast, replacements, checkpoint } = options;

  validateObject(cast, 'cast');
  validateObject(cast.spawns, 'cast.spawns');
  validateMethods(options.orders, 'options.orders', 'current');
  validateMethods(options.audio, 'options.audio', 'play', 'stop');
  validateMethods(options, 'options', 'forPlayer');
  validateMethods(cast, 'cast', 'shared');
  validateInteger(checkpoint, 'checkpoint');

  const restart = street.restartAt(checkpoint);

  if (!restart) {
    throw new RangeError(`Unsupported stage checkpoint ${String(checkpoint)}`);
  }

  const { opens } = restart;
  const firstColumn = street.columnAt(opens.at ?? 0);
  const endColumn = street.columnAt(opens.gate ?? 100);
  const view = camera();
  const units = streetUnits(cast.kinds, {
    shared: cast.shared,
    rules: GameParameters,
    audio: options.audio,
    forPlayer: options.forPlayer,
    orders: options.orders,
    randomInteger: options.randomInteger,
    camera: view,
    play: {
      enemyReach: street.enemyReach,
      fastMomentum: street.fastMomentum ?? false,
      award: options.award,
      get player() {
        return units.player;
      },
      unitOf: (state) => units.unitOf(state),
      leave: (state) => units.leave(state),
      strike: (actor, hit, origin) => {
        const landed = strike(units, actor, hit, origin);

        talk?.swung(actor.state, landed);

        return landed;
      },
      canUseWeapon: () => units.canUseWeapon(),
      broadcast: (actor, signal) => broadcast(units, actor, signal),
      launch: (actor, move) => field.launch(actor, move),
      summon: (preset) => field.summon(preset),
      hasRoomToSummon: (preset) => field.hasRoomToSummon(preset),
      changeSize: (state, size) => field.changeSize(state, size),
    },
  });

  const talk = options.chatter && chatter({ units, ...options.chatter });
  const scenery = streetScenery({ camera: view, units, pictures: cast.pictures, replacements });
  const grit = dirt({ units, pictures: cast.pictures });
  const motion = unitMotion(units, view);
  const script = encounter(
    {
      spawns: cast.spawns,
      enter: (spawn, behavior) => field.enter(spawn, behavior),
      hasAnyOf: (spawn) => units.hasAnyOf(spawn),
      triggerEnemyTimeouts: (spawn) => units.triggerEnemyTimeouts(spawn),
      hasPassedColumn: (column) => view.hasPassedColumn(column),
      reachCheckpoint: options.reachCheckpoint,
    },
    street,
    restart.index,
  );

  // Only an actual turn ages the artwork. Opening scrolls, hit pauses and repaints stay still.
  let animationMs = 0;

  function animate(): void {
    animationMs += STEP_MS;
    units.advanceAnimations();
    units.showSelectedPoses();
    units.unitsMovedSincePicture = true;
    talk?.turn();
  }

  async function moveAndPresent(active: boolean, outgoing?: Image): Promise<boolean> {
    if (!options.beginFrame()) {
      return false;
    }

    // A blow shakes the view as it lands. A body that this turn throws against the edge has yet to be
    // seen going there, so its crash shakes the next turn.
    const struck = view.shakeRequested;

    motion.scroll(field.scrolling);
    motion.update();

    if (struck) {
      await view.shake(() => options.showImpact(outgoing));
    }

    return options.present(active, outgoing);
  }

  const field: Playfield = {
    street,
    units,
    camera: view,
    encounter: script,
    chatter: talk,
    get entry() {
      return scenery.entry;
    },
    get entering() {
      return view.isEntering();
    },
    get playerPresent() {
      return units.player.role === PLAYER_KIND;
    },
    get cleared() {
      return (
        script.state.scrollGate === 'background-held' &&
        script.state.finished &&
        units.countEnemies() === 0
      );
    },
    stamina(timeUp) {
      validateBoolean(timeUp, 'timeUp');

      if (timeUp && units.player.health > 0) {
        units.player.health--;
      }

      const opponent = units.updateOpponent();

      return { health: units.player.health, opponent: opponent && units.unitOf(opponent) };
    },
    enter(spawn, behavior = SpawnBehavior.Default) {
      validateSpawn(spawn, behavior);

      if (!units.hasPlaceFor(spawn.role) || units.countPlaced() >= PLACES.length) {
        return 'retry';
      }

      return field.spawn(spawn, behavior);
    },
    spawn(spawn, behavior = SpawnBehavior.Default) {
      validateSpawn(spawn, behavior);

      if (!units.hasPlaceFor(spawn.role)) {
        throw new RangeError(`The street is full: a ${spawn.role} cannot come in`);
      }

      const made = bring(units, cast.kinds, spawn, behavior);

      return typeof made === 'string' ? made : 'spawned';
    },
    launch(owner, move) {
      validateObject(owner, 'owner');
      validateObject(move, 'move');
      const spawn = requiredNamed(cast.spawns, move.kind);

      validateSpawn(spawn, move.behavior);
      validateInteger(move.xOffset, 'move.xOffset', Number.MIN_SAFE_INTEGER);
      validateInteger(move.yOffset, 'move.yOffset', Number.MIN_SAFE_INTEGER);
      validateBoolean(move.inheritFacing, 'move.inheritFacing');

      if (!units.hasPlaceFor(spawn.role)) {
        return false;
      }

      const made = bring(units, cast.kinds, spawn, move.behavior);

      if (typeof made === 'string') {
        return false;
      }

      positionCompanion(owner, made, move);

      return true;
    },
    hasRoomToSummon(preset) {
      const spawn = cast.spawns[preset];

      return (
        spawn !== undefined && units.hasPlaceFor(spawn.role) && units.countPlaced() < PLACES.length
      );
    },
    summon(preset) {
      const spawn = cast.spawns[preset];

      return spawn !== undefined && field.enter(spawn) === 'spawned';
    },
    changeSize(state, request) {
      return changeSize(units, state, request);
    },
    get scrolling() {
      return script.state.scrollGate === 'scrolling';
    },
    holdAtStreetEnd() {
      if (view.worldColumn >= endColumn) {
        script.state.scrollGate = 'background-held';
      }
    },
    open() {
      ok(!scenery.entry && script.status === 'ready', 'This street has already started');
      scenery.enter(opens.panorama ?? street.panorama, firstColumn);
      view.atRest();
      units.advanceTimeouts();
      script.advance();
      animate();
      view.beginPrefill(firstColumn);
    },
    dispose() {
      script.cancel();
      units.clear();
      units.opponent = undefined;
      scenery.leave();
      view.atRest();
    },
    async playTurn(check) {
      if (typeof check !== 'function') {
        throw new TypeError('check must be a function');
      }

      ok(scenery.entry, 'No street is open');
      ok(!view.isEntering(), 'The opening must finish before the first turn');
      field.holdAtStreetEnd();
      view.followPlayer(units.player.x, jumpHeight(units.player));
      units.advanceTimeouts();
      script.advance();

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
        field.holdAtStreetEnd();
      }

      await moveAndPresent(false, outgoing);

      if (opening && !view.isEntering()) {
        view.stepUnits = 0;
      }
    },
    draw(target, outgoing, progress) {
      scenery.draw(target, outgoing, progress, animationMs, (surface, head, shown, timeMs) => {
        grit.draw(surface, head, shown, timeMs);
        talk?.draw(surface, head, shown, timeMs);
      });
    },
    hide() {
      script.state.scrollGate = 'scrolling';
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

  if (previous) {
    // The timeout pulse and opponent search run across checkpoint and player changes.
    // A departed opponent leaves one blank update before the search resumes.
    // Carry its delay, never the old unit or its links into this street.
    const blankUpdate = previous.units.opponent ? 1 : 0;

    previous.dispose();
    units.timeoutPrescaler = previous.units.timeoutPrescaler;
    units.opponentCountdown = previous.units.opponentCountdown + blankUpdate;

    if (previous.camera.streetEdgeHeld) {
      view.holdStreetEdge();
    }

    if (previous.camera.shakeRequested) {
      view.requestShake();
    }
  }

  return field;
}
