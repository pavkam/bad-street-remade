// An enemy written from docs/authoring-enemies.md alone: the Stomper walks at the player and stamps
// when close. Its pictures, its two moves, its one hit and its one sound are its own.
import { Impact, SpawnBehavior } from 'badstr/game/actors/action.js';
import type { ActorSequence } from 'badstr/game/actors/actor.js';
import type { ActorFamily } from 'badstr/game/actors/families.js';
import { CombatantActor } from 'badstr/game/actors/combatant.js';
import { poseSheet } from 'badstr/game/actors/shared/pose-sheet.js';
import { step } from 'badstr/game/actors/shared/frames.js';
import type { BuiltSounds } from 'badstr/game/audio/cue-book.js';
import { SoundCueId } from 'badstr/game/audio/sound-cues.js';
import { ActorSize } from 'badstr/game/entities/street-room.js';
import { type ActorSpawn, type EnemyCast, ENTER_FROM_RIGHT } from 'badstr/game/entities/entry.js';
import { requiredNamed } from 'badstr/game/encoding.js';
import type { IndexedBitmap } from 'badstr/resources.js';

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

export function makeStomper(
  pictures: Readonly<Record<string, IndexedBitmap>>,
  sounds: BuiltSounds,
): ActorFamily {
  const sheet = poseSheet(
    'stomper',
    {
      Stand: {},
      Walk: {},
      Stomp: {},
      Hurt: {},
      Down: {},
    },
    { walkSecond: 'Walk' },
    pictures,
    { fighter: { stand: 'Stand', hurt: 'Hurt', fallen: 'Down' } },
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

  /** How close the player must come (world units) for the stomper to stomp. */
  const STOMP_REACH = 60;

  class StomperActor extends CombatantActor {
    starts = { [SpawnBehavior.Default]: (): ActorSequence => this.approach() };

    *approach(): ActorSequence {
      this.face('linked');
      this.react('interruptible', () => this.horizontalPlayerDistance() < STOMP_REACH, {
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
      [STOMPER_KIND]: { actor: StomperActor, size: ActorSize.Ordinary, poses: sheet },
    },
    spawns: { [STOMPER_PRESET]: STOMPER_SPAWN },
    hits: {
      [STOMP_HIT]: { impact: Impact.Low, height: 40, near: 10, far: 60, damage: 1 },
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
