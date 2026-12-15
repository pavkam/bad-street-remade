import { requiredAt } from '../encoding.js';
import { NO_LANE } from '../entities/artwork-rules.js';
import type { ActorContext } from './context.js';
import { poseSelector } from './pose-selector.js';
import type { PoseRef } from './shared/pose-sheet.js';
import { toSubpixels } from '../entities/coordinates.js';
import { type Entity, FLOOR_ROW } from '../entities/pool.js';
import { ActorDirection, FramePhase, MotionPhase } from '../entities/motion-rules.js';
import { EntityRole } from '../entities/entity-slots.js';
import type { ControlSource } from '../input/controls.js';
import { type Script, type ScriptSequence, ScriptSignal } from '../scripting.js';

const HEIGHT_PERIOD = 256;

export type ActorMotion = 'stop' | 'preserve' | { readonly speed: number };

export interface ActorFrame {
  /** Which pose the frame shows; the entity keeps its selector (see poseSelector). */
  readonly pose: PoseRef;
  readonly duration: number;
  readonly verticalStep: number | 'ground';
  readonly motion: ActorMotion;
}

export type ActorSequence = ScriptSequence;

export interface ActorServices {
  releaseAsset(slot: number): void;
  readonly controls: ControlSource;
  redrawLives(): void;
}

export interface ActorUpdate {
  readonly kind: 'actor';
  readonly removed: boolean;
}

/** One actor drives one entity record (its slot in the pool) with a running script. */
export abstract class Actor {
  protected sequence: Script | undefined;
  protected servicesValue: ActorServices | undefined;
  framesPresented = 0;
  removed = false;
  lastFrame: ActorFrame | null = null;

  constructor(
    readonly game: ActorContext,
    readonly slot: number,
    readonly state: Entity,
  ) {}

  protected abstract createAnimation(): Script;

  get running(): boolean {
    return this.sequence !== undefined;
  }

  start(): void {
    this.stop();
    this.framesPresented = 0;
    this.removed = false;
    this.lastFrame = null;
    this.sequence = this.createAnimation();
  }

  stop(): void {
    this.sequence?.cancel();
    this.sequence = undefined;
  }

  get services(): ActorServices {
    if (!this.servicesValue) {
      throw new Error('Actor is outside a simulation update');
    }

    return this.servicesValue;
  }

  advance(services: ActorServices): ActorUpdate {
    if (!this.sequence) {
      throw new Error('Actor has no active animation');
    }

    this.servicesValue = services;
    this.sequence.tick();

    return { kind: 'actor', removed: this.removed };
  }

  remove(): ScriptSignal {
    this.services.releaseAsset(this.slot);
    this.state.artwork = undefined;
    this.state.role = EntityRole.Unused;
    this.removed = true;

    return ScriptSignal.Continue;
  }

  refresh(): ScriptSignal {
    this.removed = this.transition('refresh', this.services).removed;

    return ScriptSignal.Pause;
  }

  resume(): ScriptSignal {
    this.removed = this.transition('resume', this.services).removed;

    return ScriptSignal.Pause;
  }

  protected abstract transition(kind: 'refresh' | 'resume', services: ActorServices): ActorUpdate;

  presentFrame(frame: ActorFrame): ScriptSignal {
    if (frame.motion === 'stop') {
      this.state.motionPhase = MotionPhase.Inactive;
    } else if (frame.motion !== 'preserve') {
      this.state.motionRate = toSubpixels(frame.motion.speed);
      this.state.movingLeft = this.state.direction === ActorDirection.Left;
      this.state.motionPhase = MotionPhase.Continuous;
    }

    const selector = poseSelector(frame.pose, requiredAt(this.game.roles, this.state.role).sheet);

    if (this.state.frameSelector !== selector) {
      this.state.frameSelector = selector;
      this.state.framePhase = FramePhase.Pending;
    }

    this.state.frameDuration = frame.duration;
    this.state.frameDurationCopy = frame.duration;

    if (frame.verticalStep === 'ground') {
      const variant = this.state.artwork;

      if (variant === undefined) {
        throw new Error('Actor has no artwork variant');
      }

      const lane = variant.spawnLane;

      this.state.y = lane >= NO_LANE ? FLOOR_ROW : this.game.entities.laneGroundRow(lane);
    } else {
      this.state.y =
        (((this.state.y + frame.verticalStep) % HEIGHT_PERIOD) + HEIGHT_PERIOD) % HEIGHT_PERIOD;
    }

    this.lastFrame = frame;
    this.framesPresented++;

    return ScriptSignal.Pause;
  }

  /** Presents each frame in turn, pausing after every one. */
  *presentFrames(frames: readonly ActorFrame[]): ActorSequence {
    for (const frame of frames) {
      yield this.presentFrame(frame);
    }
  }
}
