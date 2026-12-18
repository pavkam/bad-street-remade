import type { Pose } from '../../units/shared/pose-sheet.js';
import type { Cast } from '../../units/cast.js';
import type { Street } from '../street.js';
import type { StreetShake } from '../shake.js';
import { PLAYER_SLOT, Slots } from './slots.js';
import { UnitRoster } from './roster.js';
import type { SpawnResult, UnitServices } from '../../units/index.js';
import { seeAtEntry, UnitSpawner } from './spawner.js';
import { Geometry } from '../../units/geometry.js';
import { SlotMotion } from './motion.js';
import type { UnitSpawn } from '../entry.js';
import type { SpawnBehavior } from '../../units/action.js';
import { advanceAnimation } from '../../units/action-cycle.js';
import { GameParameters } from '../../parameters.js';
import { PlayerUnit } from '../../units/player/player.js';
import { cut } from '../../spike.js';
import { UnitKind } from '../../units/kinds.js';

/** What the playfield is made from. */
export interface PlayfieldOptions {
  /** The pose every place shows before a unit has stood in it. */
  readonly startingPose: Pose;
  /** The class and the description of every kind that can stand in the street. */
  readonly kinds: Pick<Cast, 'unitClasses' | 'roles'>;
  /** The street being played. */
  readonly street: () => Pick<Street, 'fastMomentum'>;
  readonly shake: StreetShake;
  /** The lives the panel shows changed. */
  readonly redrawLives: () => void;
}

/**
 * The street while it is played: its five places, who stands in them, who may enter, and how everyone
 * moves. The street's script sends units in (`enter`), the camera carries them (`scrollLeft`), and the
 * stage loop runs them once a frame, from the highest place down: `act`, `chooseActions`, `move`.
 */
export class Playfield {
  readonly slots: Slots;
  readonly units: UnitRoster;
  readonly spawner: UnitSpawner;
  readonly geometry = new Geometry();
  readonly motion: SlotMotion;
  private readonly services: UnitServices;

  constructor(private readonly options: PlayfieldOptions) {
    const { startingPose, kinds, shake, redrawLives } = options;

    this.slots = new Slots(startingPose);
    this.units = new UnitRoster({ slots: this.slots, unitClasses: kinds.unitClasses });
    this.spawner = new UnitSpawner(this.slots, this.units, kinds.roles);
    this.motion = new SlotMotion(this.slots, this.geometry, shake);
    this.services = this.createServices({ redrawLives });
  }

  /** What a unit may ask for during its update: leaving its room, and showing the lives again. */
  createServices({ redrawLives }: Pick<UnitServices, 'redrawLives'>): UnitServices {
    return { leaveRoom: (unit) => this.spawner.leaveRoom(unit), redrawLives };
  }

  /**
   * A unit of the street's script comes in: it takes the lowest free place. 'retry' when every place
   * the street lets its script fill is taken, or when the unit's size waits for room.
   */
  enter(spawn: UnitSpawn, behavior?: SpawnBehavior): SpawnResult {
    const free = this.slots.lowestFreeWithRoom(cut('zero') && spawn.role !== UnitKind.Player);

    if (free === undefined) {
      return 'retry';
    }

    const result = this.spawner.spawn(free, spawn, behavior);

    if (result === 'spawned') {
      seeAtEntry(free, 'street entry');
    }

    return result;
  }

  /**
   * Every unit plays one update of its action, and the poses they chose are shown. They have moved
   * with that: until a picture has them, a step an action asked for is still theirs to take.
   */
  act(): void {
    this.advanceAnimations();
    this.slots.showSelectedPoses();
    this.slots.unitsMovedSincePicture = true;
  }

  /** Every unit plays one update of its action; the player's jump loses momentum. */
  advanceAnimations(services: UnitServices = this.services): void {
    for (const slot of this.slots.inUse()) {
      advanceAnimation(this.units.of(slot), services);
    }

    const { momentumDecay } = GameParameters.jump;
    const player = this.units.get(PLAYER_SLOT);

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
    for (const slot of this.slots.allSlots()) {
      this.slots.free(slot);
    }
  }

  /** A stage begins: every unit goes, and every place is as new. */
  clear(): void {
    this.spawner.clearSlots();
  }

  /** A stage is over: nothing glides on. */
  stopGliding(): void {
    for (const slot of this.slots.allSlots()) {
      slot.motion.framesLeft = 0;
    }
  }
}
