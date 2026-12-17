import type { Pose } from '../../units/shared/pose-sheet.js';
import type { Cast } from '../../units/cast.js';
import type { Street } from '../street.js';
import type { StreetShake } from '../shake.js';
import { PLAYER_SLOT, Slots } from './slots.js';
import { ActorRoster } from './roster.js';
import { ActorSpawner, type SpawnResult } from './spawner.js';
import { Geometry } from '../../units/geometry.js';
import { SlotMotion } from './motion.js';
import type { ActorServices } from '../../units/actor-engine.js';
import type { ActorSpawn } from '../entry.js';
import type { SpawnBehavior } from '../../units/action.js';
import { advanceAnimation } from '../../units/action-cycle.js';
import { GameParameters } from '../../parameters.js';
import { PlayerActor } from '../../units/player/player.js';

/** What the playfield is made from. */
export interface PlayfieldOptions {
  /** The pose every place shows before an actor has stood in it. */
  readonly startingPose: Pose;
  /** The class and the description of every kind that can stand in the street. */
  readonly kinds: Pick<Cast, 'actorClasses' | 'roles'>;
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
  readonly actors: ActorRoster;
  readonly spawner: ActorSpawner;
  readonly geometry = new Geometry();
  readonly motion: SlotMotion;
  private readonly services: ActorServices;

  constructor(private readonly options: PlayfieldOptions) {
    const { startingPose, kinds, shake, redrawLives } = options;

    this.slots = new Slots(startingPose);
    this.actors = new ActorRoster({ slots: this.slots, actorClasses: kinds.actorClasses });
    this.spawner = new ActorSpawner(this.slots, this.actors, kinds.roles);
    this.motion = new SlotMotion(this.slots, this.geometry, shake);
    this.services = this.createServices({ redrawLives });
  }

  /** What an actor may ask for during its update: leaving its room, and showing the lives again. */
  createServices({ redrawLives }: Pick<ActorServices, 'redrawLives'>): ActorServices {
    return { leaveRoom: (actor) => this.spawner.leaveRoom(actor), redrawLives };
  }

  /**
   * A unit of the street's script comes in: it takes the lowest free place. 'retry' when every place
   * the street lets its script fill is taken, or when the unit's size waits for room.
   */
  enter(spawn: ActorSpawn, behavior?: SpawnBehavior): SpawnResult {
    const free = this.slots.lowestFreeWithRoom();

    return free === undefined ? 'retry' : this.spawner.spawn(free, spawn, behavior);
  }

  /**
   * Every unit plays one update of its action, and the poses they chose are shown. They have moved
   * with that: until a picture has them, a step an action asked for is still theirs to take.
   */
  act(): void {
    this.advanceAnimations();
    this.slots.showSelectedPoses();
    this.slots.actorsMovedSincePicture = true;
  }

  /** Every unit plays one update of its action; the player's jump loses momentum. */
  advanceAnimations(services: ActorServices = this.services): void {
    for (const slot of this.slots.inUse()) {
      advanceAnimation(this.actors.of(slot), services);
    }

    const { momentumDecay } = GameParameters.jump;
    const player = this.actors.get(PLAYER_SLOT);

    if (player instanceof PlayerActor && player.state.role !== undefined) {
      player.loseJumpMomentum(
        this.options.street().fastMomentum ? momentumDecay.fast : momentumDecay.normal,
      );
    }
  }

  /** Every unit takes the requests made of it and settles what it does next. */
  chooseActions(): void {
    this.actors.prepareActions();
  }

  /** Every unit moves on, before the picture is drawn. */
  move(): void {
    this.motion.update();
  }

  /** The camera moved on by so many world units: everyone is that much further left on the screen. */
  scrollLeft(distance: number): void {
    this.motion.scrollActorsLeft(distance);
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
