// A worked example of docs/authoring-enemies.md: an enemy of its own, written in TypeScript. The Lurker
// crawls at the player, throws pebbles from afar (each enters with a start only this enemy knows),
// pounces when close, shrugs off a first blow and falls to a second, and burrows away when its time
// is up. Its pictures are copies of shipped ones under new names (examples/lurker/pictures). The
// street it appears in is street.ts; page.ts plays both in a page of their own.
import { type ActionSelection, SpawnBehavior } from 'badstr/units/action.js';
import { Impact } from 'badstr/combat/impact.js';
import type { ActorSequence, Starts } from 'badstr/units/actor.js';
import { ActorSize } from 'badstr/units/actor-size.js';
import { Fighter } from 'badstr/units/enemies/fighter.js';
import { companion, enemy } from 'badstr/units/declaration.js';
import { Projectile } from 'badstr/units/projectiles/projectile.js';
import { step } from 'badstr/units/shared/frames.js';
import type { GameSound } from 'badstr/sounds/game-sound.js';
import { jump } from 'badstr/sounds/jump.js';
import { instrument, notes } from 'badstr/sounds/notation.js';

declare module 'badstr/units/action.js' {
  /** The pebble's way of entering that only this enemy knows. */
  interface FamilyBehaviors {
    tumble: true;
  }
}

/** A way of entering that only this enemy knows: the pebble tumbles on the way. */
export const TUMBLE = 'tumble' as const;

/**
 * The pounce: a low growl that rises into the leap. It is as strong as a jump, so it does not interrupt one
 * and is not interrupted by one.
 */
export const pounceSound: GameSound = {
  name: 'lurker-pounce',
  strength: jump.strength,
  voices: [
    function* growl() {
      yield instrument({ transpose: -1, glide: 6, vibrato: { depth: 40, halfCycleSteps: 3 } });
      yield* notes('C3/6 G3/12');
    },
    function* leap() {
      yield instrument({ transpose: -2, glide: 5 });
      yield* notes('D4/1~ G5/18');
    },
  ],
};

/** What decides the Lurker's choices (an enemy from outside brings its own values). */
const lurkerTuning = {
  /** He pounces again at once instead of crawling on. */
  pounceAgainPercent: 40,
  /** He throws a pebble when the player is closer than this (world units). */
  throwRange: 120,
  /** He pounces when the player is closer than this (world units). */
  pounceRange: 50,
} as const;

const BODY = { near: 8, far: 30, floor: 24, ceiling: 80 };
const PEBBLE_BODY = { near: 0, far: 20, floor: 0, ceiling: 36 };

/** The pebble the Lurker throws: it flies at the player, or tumbles on the way. */
const pebble = companion({
  name: 'pebble',
  attributes: { size: ActorSize.Prop, health: 1 },
  poses: { Flying: { anchor: 10, hurt: PEBBLE_BODY }, Tumbling: { anchor: 10, hurt: PEBBLE_BODY } },
  hits: { pebble: { impact: Impact.Combination, height: 20, near: 0, far: 20, damage: 1 } },
  actor: ({ poses, hits }) => {
    const moves = {
      pebble: {
        flight: step(poses.Flying, { speed: 10 }),
        hit: { ...hits.pebble, contactAhead: null },
      },
      tumblingPebble: {
        flight: step(poses.Tumbling, { speed: 10 }),
        hit: { ...hits.pebble, contactAhead: null },
      },
    };

    return class PebbleActor extends Projectile {
      protected override readonly starts: Starts = {
        [SpawnBehavior.Default]: () => this.flyUntilHit(moves.pebble),
        [TUMBLE]: () => this.flyUntilHit(moves.tumblingPebble),
      };
    };
  },
});

export const lurker = enemy({
  name: 'lurker',
  poses: {
    CrawlWide: { anchor: 20, hurt: BODY },
    CrawlMid: { anchor: 20, hurt: BODY },
    CrawlLow: { anchor: 20, hurt: BODY },
    Pounce: { anchor: 20, hurt: BODY },
    Stagger: { anchor: 20, hurt: BODY },
    Down: { anchor: 20, hurt: { near: 8, far: 36, floor: 4, ceiling: 26 } },
    Flinch: { anchor: 20, hurt: BODY },
    Burrow: { anchor: 20, hurt: BODY },
  },
  reactions: {
    stance: 'CrawlWide',
    walkSecond: 'CrawlMid',
    walkThird: 'CrawlLow',
    recoil: 'Stagger',
    grounded: 'Down',
    reel: 'Stagger',
    head: 'Stagger',
    flinch: 'Flinch',
  },
  attributes: { timeoutFrames: 320 },
  enters: { right: {} },
  hits: { pounce: { impact: Impact.Knockdown, height: 40, near: 10, far: 60, damage: 2 } },
  companions: [pebble],

  actor: ({ poses, hits }) => {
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
          kind: pebble.name,
          behavior: TUMBLE,
          xOffset: 24,
          yOffset: 20,
          inheritFacing: true,
        },
        recover: step(poses.CrawlMid, { hold: 2 }),
      },
      pounce: {
        crouch: step(poses.CrawlLow, { hold: 2, ground: true, stop: true }),
        // eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the height gained on each update of the leap
        leap: [10, 6, 2, -2, -6, -10].map((shift) => step(poses.Pounce, { shift, speed: 8 })),
        land: step(poses.CrawlWide, { hold: 3, ground: true, stop: true }),
      },
      stagger: [step(poses.Stagger, { hold: 6, stop: true })],
      burrow: [
        step(poses.Burrow, { hold: 4, stop: true }),
        step(poses.Down, { hold: 4, stop: true }),
      ],
    };

    class LurkerActor extends Fighter {
      private blowsTaken = 0;

      protected override readonly starts: Starts = {
        [SpawnBehavior.Default]: () => this.approach(),
      };

      override impactResponse(impact: Impact): ActionSelection | undefined {
        this.blowsTaken++;

        if (this.blowsTaken === 1) {
          return this.reaction(() => this.staggered(), 'stagger');
        }

        return super.impactResponse(impact);
      }

      protected override *whenTimedOut(): ActorSequence {
        yield* this.burrowAway();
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
        this.face('partner');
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
        this.sound(pounceSound);
        yield* this.presentFrames(moves.pounce.leap);
        this.strike(hits.pounce);
        yield this.presentFrame(moves.pounce.land);

        if (this.chance(lurkerTuning.pounceAgainPercent)) {
          yield this.refresh();
        }

        yield this.remove();
      }
    }

    return LurkerActor;
  },
});
