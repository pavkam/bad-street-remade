// An enemy written from docs/authoring-enemies.md alone: the Stomper walks at the player and stamps
// when close. Its pictures, its two moves, its one hit and its one sound are its own.
import { Impact, SpawnBehavior } from '../../game/actors/action.js';
import type { ActorSequence } from '../../game/actors/actor.js';
import type { ActorFamily } from '../../game/actors/families.js';
import { CombatantActor } from '../../game/actors/combatant.js';
import { poseSheet } from '../../game/actors/shared/pose-sheet.js';
import { step } from '../../game/actors/shared/frames.js';
import type { BuiltSounds } from '../../game/audio/cue-book.js';
import { SoundCueId } from '../../game/audio/sound-cues.js';
import { ArtworkVariant } from '../../game/entities/artwork-rules.js';
import { type ActorSpawn, type EnemyCast, ENTER_FROM_RIGHT } from '../../game/entities/entry.js';
import { requiredNamed } from '../../game/encoding.js';
import type { IndexedBitmap } from '../../resources.js';

export const STOMPER_KIND = 'stomper';
export const STOMPER_PRESET = 'stomper';
export const STOMP_HIT = 'stomp';
export const STOMP_CUE = 'stomper-thud';

/** Where it enters and how it starts; a street's cast holds this very object. */
export const STOMPER_SPAWN: ActorSpawn = {
  role: STOMPER_KIND,
  health: 2,
  entry: ENTER_FROM_RIGHT,
  timeoutSeconds: 9.6,
};
export const STOMPER_CAST: EnemyCast = { entries: { right: STOMPER_SPAWN } };

const BODY = { near: 8, far: 30, floor: 24, ceiling: 80 };

export function makeStomper(
  pictures: Readonly<Record<string, IndexedBitmap>>,
  sounds: BuiltSounds,
): ActorFamily {
  const sheet = poseSheet(
    'stomper',
    {
      Stand: { anchor: 20, hurt: BODY },
      Walk: { anchor: 20, hurt: BODY },
      Stomp: { anchor: 20, hurt: BODY },
      Hurt: { anchor: 20, hurt: BODY },
      Down: { anchor: 20, hurt: { near: 8, far: 36, floor: 4, ceiling: 26 } },
    },
    {
      stance: 'Stand',
      walkSecond: 'Walk',
      walkThird: 'Stand',
      walkFourth: 'Walk',
      recoil: 'Hurt',
      grounded: 'Down',
      reel: 'Hurt',
      head: 'Hurt',
      flinch: 'Hurt',
    },
    pictures,
  );
  const poses = sheet.poses;

  const MOVES = {
    walk: {
      stride: [
        step(poses.Stand, { hold: 3, ground: true, speed: 3 }),
        step(poses.Walk, { hold: 3 }),
      ],
    },
    stomp: {
      raise: step(poses.Stand, { hold: 6, stop: true }),
      slam: step(poses.Stomp, { hold: 8 }),
    },
  };

  class StomperActor extends CombatantActor {
    starts = { [SpawnBehavior.Default]: (): ActorSequence => this.approach() };

    *approach(): ActorSequence {
      this.face('linked');
      this.react('interruptible', () => this.horizontalPlayerDistance() < 60, {
        create: () => this.stomp(),
      });

      for (;;) {
        yield* this.presentFrames(MOVES.walk.stride);
      }
    }

    *stomp(): ActorSequence {
      yield this.presentFrame(MOVES.stomp.raise);
      this.sound(STOMP_CUE);
      this.strike({ definition: STOMP_HIT });
      yield this.presentFrame(MOVES.stomp.slam);
      yield this.refresh();
    }
  }

  return {
    kinds: {
      [STOMPER_KIND]: { actor: StomperActor, artwork: ArtworkVariant.LowerLeft, poses: sheet },
    },
    spawns: { [STOMPER_PRESET]: STOMPER_SPAWN },
    hits: {
      [STOMP_HIT]: { impact: Impact.Low, height: -40, near: 10, far: 60, damage: 1 },
    },
    pictures,
    sounds: {
      cues: {
        [STOMP_CUE]: { score: requiredNamed(sounds.cues, STOMP_CUE), like: SoundCueId.Jump },
      },
      instruments: sounds.instruments,
    },
  };
}
