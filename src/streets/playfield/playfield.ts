import type { Cast } from '../../units/cast.js';
import type { Street } from '../street.js';
import type { StreetShake } from '../shake.js';
import { StreetUnits } from './street-units.js';
import type { SpawnResult, UnitServices } from '../../units/index.js';
import { UnitSpawner } from './spawner.js';
import { Geometry } from '../../units/geometry.js';
import { UnitMotion } from './motion.js';
import type { UnitSpawn } from '../entry.js';
import type { SpawnBehavior } from '../../units/action.js';
import { advanceAnimation } from '../../units/action-cycle.js';
import { GameParameters } from '../../parameters.js';
import { PlayerUnit } from '../../units/player/player.js';

/** What the playfield is made from. */
export interface PlayfieldOptions {
  /** The class and the description of every kind that can stand in the street. */
  readonly kinds: Pick<Cast, 'unitClasses' | 'roles' | 'sheets'>;
  /** The street being played. */
  readonly street: () => Pick<Street, 'fastMomentum'>;
  readonly shake: StreetShake;
  /** The lives the panel shows changed. */
  readonly redrawLives: () => void;
}

/**
 * The street while it is played: who stands in it, who may enter, and how everyone moves. The
 * street's script sends units in (`enter`), the camera carries them (`scrollLeft`), and the stage loop
 * runs them once a frame, the newest first and the player last: `act`, `chooseActions`, `move`.
 */
export class Playfield {
  /** Everyone in the street, in the order they came in. */
  readonly units: StreetUnits;
  readonly spawner: UnitSpawner;
  readonly geometry = new Geometry();
  readonly motion: UnitMotion;
  private readonly services: UnitServices;

  constructor(private readonly options: PlayfieldOptions) {
    const { kinds, shake, redrawLives } = options;

    this.units = new StreetUnits(kinds.unitClasses);
    this.spawner = new UnitSpawner(this.units, kinds);
    this.motion = new UnitMotion(this.units, this.geometry, shake);
    this.services = this.createServices({ redrawLives });
  }

  /** What a unit may ask for during its update: leaving its room, and showing the lives again. */
  createServices({ redrawLives }: Pick<UnitServices, 'redrawLives'>): UnitServices {
    return { leaveRoom: (unit) => this.spawner.leaveRoom(unit), redrawLives };
  }

  /**
   * A unit of the street's script comes in. 'retry' while the street is full or its room is all in
   * use, or when the unit's size waits for room.
   */
  enter(spawn: UnitSpawn, behavior?: SpawnBehavior): SpawnResult {
    return this.spawner.enter(spawn, behavior);
  }

  /**
   * Every unit plays one update of its action, and the poses they chose are shown. They have moved
   * with that: until a picture has them, a step an action asked for is still theirs to take.
   */
  act(): void {
    this.advanceAnimations();
    this.units.showSelectedPoses();
    this.units.unitsMovedSincePicture = true;
  }

  /** Every unit plays one update of its action; the player's jump loses momentum. */
  advanceAnimations(services: UnitServices = this.services): void {
    for (const unit of this.units.inPlay()) {
      advanceAnimation(unit, services);
    }

    const { momentumDecay } = GameParameters.jump;
    const player = this.units.unitOf(this.units.player);

    if (player instanceof PlayerUnit && player.state.role !== undefined) {
      player.loseJumpMomentum(
        this.options.street().fastMomentum ? momentumDecay.fast : momentumDecay.normal,
      );
    }
  }

  /** Every unit takes the requests made of it and settles what it does next. */
  chooseActions(): void {
    this.units.prepareActions();
  }

  /** Every unit moves on, before the picture is drawn. */
  move(): void {
    this.motion.update();
  }

  /** The camera moved on by so many world units: everyone is that much further left on the screen. */
  scrollLeft(distance: number): void {
    this.motion.scrollUnitsLeft(distance);
  }

  /** Nobody is shown any more; what the units were doing is kept until the next stage clears it. */
  empty(): void {
    this.units.empty();
  }

  /** A stage begins: every unit goes. */
  clear(): void {
    this.units.clear();
  }

  /** A stage is over: nothing glides on. */
  stopGliding(): void {
    for (const { state } of this.units.inPlay()) {
      state.motion.framesLeft = 0;
    }
  }
}
