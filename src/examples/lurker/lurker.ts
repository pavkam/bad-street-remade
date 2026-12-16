// A worked example of docs/authoring-enemies.md: a family of its own, written in TypeScript. The Lurker
// crawls at the player, throws pebbles from afar (each enters with a start only this family knows),
// pounces when close, shrugs off a first blow and falls to a second, and burrows away when its time
// is up. Its pictures are copies of shipped ones under new names (examples/lurker/pictures). The
// street it appears in is street.ts; page.ts plays both in a page of their own.
import { type ActionSelection, Impact, SpawnBehavior } from '../../game/actors/action.js';
import type { ActorSequence } from '../../game/actors/actor.js';
import type { ActorFamily } from '../../game/actors/families.js';
import { CombatantActor } from '../../game/actors/combatant.js';
import { ProjectileActor } from '../../game/actors/props/projectile-actor.js';
import { poseSheet } from '../../game/actors/shared/pose-sheet.js';
import { step } from '../../game/actors/shared/frames.js';
import type { BuiltSounds } from '../../game/audio/cue-book.js';
import { SoundCueId } from '../../game/audio/sound-cues.js';
import { ArtworkVariant } from '../../game/entities/artwork-rules.js';
import { ENTER_AT_OWNER, ENTER_FROM_RIGHT } from '../../game/entities/entry.js';
import { requiredNamed } from '../../game/encoding.js';
import type { IndexedBitmap } from '../../resources.js';

export const LURKER_KIND = 'lurker';
export const PEBBLE_KIND = 'pebble';
export const LURKER_PRESET = 'lurker';
export const PEBBLE_PRESET = 'pebble';
export const PEBBLE_HIT = 'pebble';
export const POUNCE_HIT = 'pounce';
/** The Lurker's own sound (examples/lurker/sounds/lurker-pounce.score). */
export const POUNCE_CUE = 'lurker-pounce';
/** A way of entering that only this family knows: the pebble tumbles on the way. */
export const TUMBLE = 'tumble';

/** What decides the Lurker's choices (a family from outside brings its own values). */
export const lurkerTuning = {
  /** He pounces again at once instead of crawling on. */
  pounceAgainPercent: 40,
  /** He throws a pebble when the player is closer than this (world units). */
  throwRange: 120,
  /** He pounces when the player is closer than this (world units). */
  pounceRange: 50,
} as const;

const BODY = { near: 8, far: 30, floor: 24, ceiling: 80 };

export function makeLurker(
  pictures: Readonly<Record<string, IndexedBitmap>>,
  sounds: BuiltSounds,
): ActorFamily {
  const lurkerSheet = poseSheet(
    'lurker',
    {
      CrawlWide: { anchor: 20, hurt: BODY },
      CrawlMid: { anchor: 20, hurt: BODY },
      CrawlLow: { anchor: 20, hurt: BODY },
      Pounce: { anchor: 20, hurt: BODY },
      Stagger: { anchor: 20, hurt: BODY },
      Down: { anchor: 20, hurt: { near: 8, far: 36, floor: 4, ceiling: 26 } },
      Flinch: { anchor: 20, hurt: BODY },
      Burrow: { anchor: 20, hurt: BODY },
    },
    {
      stance: 'CrawlWide',
      walkSecond: 'CrawlMid',
      walkThird: 'CrawlLow',
      recoil: 'Stagger',
      grounded: 'Down',
      reel: 'Stagger',
      head: 'Stagger',
      flinch: 'Flinch',
    },
    pictures,
  );
  const pebbleSheet = poseSheet(
    'pebble',
    {
      Flying: { anchor: 10, hurt: { near: 0, far: 20, floor: 0, ceiling: 36 } },
      Tumbling: { anchor: 10, hurt: { near: 0, far: 20, floor: 0, ceiling: 36 } },
    },
    {},
    pictures,
  );
  const poses = lurkerSheet.poses;

  const moves = {
    crawl: {
      stride: [
        step(poses.CrawlWide, { hold: 2, ground: true, speed: 3 }),
        step(poses.CrawlMid, { hold: 2 }),
        step(poses.CrawlLow, { hold: 2 }),
      ],
    },
    throwPebble: {
      windUp: step(poses.CrawlLow, { hold: 3, stop: true }),
      release: step(poses.Pounce, { hold: 3 }),
      pebble: {
        preset: PEBBLE_PRESET,
        behavior: TUMBLE,
        xOffset: 24,
        yOffset: -20,
        inheritFacing: true,
      },
      recover: step(poses.CrawlMid, { hold: 2 }),
    },
    pounce: {
      crouch: step(poses.CrawlLow, { hold: 2, ground: true, stop: true }),
      leap: [-10, -6, -2, 2, 6, 10].map((shift) => step(poses.Pounce, { shift, speed: 8 })),
      land: step(poses.CrawlWide, { hold: 3, ground: true, stop: true }),
    },
    stagger: [step(poses.Stagger, { hold: 6, stop: true })],
    burrow: [
      step(poses.Burrow, { hold: 4, stop: true }),
      step(poses.Down, { hold: 4, stop: true }),
    ],
    tumblingPebble: {
      flight: step(pebbleSheet.poses.Tumbling, { speed: 10 }),
      hit: { definition: PEBBLE_HIT, anchor: null },
      hitCue: SoundCueId.Silence,
      expireCue: SoundCueId.Silence,
    },
    pebble: {
      flight: step(pebbleSheet.poses.Flying, { speed: 10 }),
      hit: { definition: PEBBLE_HIT, anchor: null },
      hitCue: SoundCueId.Silence,
      expireCue: SoundCueId.Silence,
    },
  };

  class LurkerActor extends CombatantActor {
    private blowsTaken = 0;

    override initialBehavior(): ActionSelection {
      return this.select(this.approach.bind(this), 'spawn:default');
    }

    override impactResponse(impact: Impact): ActionSelection | undefined {
      this.blowsTaken++;

      if (this.blowsTaken === 1) {
        return this.reaction(() => this.staggered(), 'stagger');
      }

      return super.impactResponse(impact);
    }

    override timeoutResponse(): ActionSelection {
      return this.select(() => this.burrowAway(), 'timeout:burrow');
    }

    *staggered(): ActorSequence {
      yield* this.presentFrames(moves.stagger);
      yield this.refresh();
    }

    *burrowAway(): ActorSequence {
      yield* this.presentFrames(moves.burrow);
      yield this.remove();
    }

    *approach(): ActorSequence {
      this.face('linked');
      this.react(
        'interruptible',
        () => this.horizontalPlayerDistance() < lurkerTuning.pounceRange,
        {
          create: () => this.pounce(),
        },
      );
      this.react('always', () => this.horizontalPlayerDistance() < lurkerTuning.throwRange, {
        create: () => this.pebbleThrow(),
      });

      for (;;) {
        yield* this.presentFrames(moves.crawl.stride);
      }
    }

    *pebbleThrow(): ActorSequence {
      yield this.presentFrame(moves.throwPebble.windUp);
      yield this.presentFrame(moves.throwPebble.release);
      this.launch(moves.throwPebble.pebble);
      yield this.presentFrame(moves.throwPebble.recover);
      yield this.refresh();
    }

    *pounce(): ActorSequence {
      yield this.presentFrame(moves.pounce.crouch);
      this.sound(POUNCE_CUE);
      yield* this.presentFrames(moves.pounce.leap);
      this.strike({ definition: POUNCE_HIT });
      yield this.presentFrame(moves.pounce.land);

      if (this.chance(lurkerTuning.pounceAgainPercent)) {
        yield this.refresh();
      }

      yield this.remove();
    }
  }

  class PebbleActor extends ProjectileActor {
    override initialBehavior(mode: SpawnBehavior): ActionSelection {
      switch (mode) {
        case SpawnBehavior.Default:
          return this.select(() => this.flyUntilHit(moves.pebble), 'spawn:default');
        case TUMBLE:
          return this.select(() => this.flyUntilHit(moves.tumblingPebble), 'spawn:default');
        default:
          return this.unknownStart(mode);
      }
    }
  }

  return {
    kinds: {
      [LURKER_KIND]: { actor: LurkerActor, artwork: ArtworkVariant.LowerLeft, poses: lurkerSheet },
      [PEBBLE_KIND]: { actor: PebbleActor, artwork: ArtworkVariant.Prop, poses: pebbleSheet },
    },
    spawns: {
      [LURKER_PRESET]: {
        role: LURKER_KIND,
        health: 3,
        entry: ENTER_FROM_RIGHT,
        timeoutSeconds: 6.4,
      },
      [PEBBLE_PRESET]: { role: PEBBLE_KIND, health: 1, entry: ENTER_AT_OWNER },
    },
    names: { behaviors: [TUMBLE] },
    hits: {
      [PEBBLE_HIT]: { impact: Impact.Combination, height: -20, near: 0, far: 20, damage: 1 },
      [POUNCE_HIT]: { impact: Impact.Knockdown, height: -40, near: 10, far: 60, damage: 2 },
    },
    pictures,
    // The pounce sounds like a jump: it does not interrupt one and is not interrupted by one.
    sounds: {
      cues: {
        [POUNCE_CUE]: { score: requiredNamed(sounds.cues, POUNCE_CUE), like: SoundCueId.Jump },
      },
      instruments: sounds.instruments,
    },
  };
}
