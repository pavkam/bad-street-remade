// A worked example of docs/authoring-enemies.md: an enemy of its own, written in TypeScript. The Lurker
// crawls at the player, throws pebbles from afar (each enters with a start only this enemy knows),
// pounces when close, shrugs off a first blow and falls to a second, and burrows away when its time
// is up. Its pictures are copies of shipped ones under new names (examples/lurker/pictures). The
// street it appears in is street.ts; page.ts plays both in a page of their own.
import pictures from 'badstr:pictures:./pictures';
import { type ActionSelection, SpawnBehavior, type Starts } from 'badstr/units/action.js';
import { hit } from 'badstr/units/hit.js';
import { Impact } from 'badstr/units/impact.js';
import { UnitSize } from 'badstr/units/unit-size.js';
import { fighter } from 'badstr/units/enemies/fighter.js';
import { companion, enemy } from 'badstr/units/declaration.js';
import { projectile } from 'badstr/units/projectiles/projectile.js';
import { step } from 'badstr/units/shared/frames.js';
import { SoundPriority } from 'badstr/units/sound-priority.js';
import { play, track } from 'badstr/audio/index.js';
import type { UnitSequence } from 'badstr/units/unit-script.js';

declare module 'badstr/units/action.js' {
  /** The pebble's way of entering that only this enemy knows. */
  interface FamilyBehaviors {
    tumble: true;
  }
}

/** A way of entering that only this enemy knows: the pebble tumbles on the way. */
export const TUMBLE = 'tumble' as const;

/** The pounce: a low growl that rises. */
export const pounceSound = track([
  function* () {
    const vibrato = { depth: 40, periodMs: 167, pull: 6 } as const;

    yield play('C2', 167, { vibrato });
    yield play('G2', 333, { vibrato });
  },
]);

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
  hits: { pebble: hit(Impact.Combination, { height: 20, near: 0, far: 20, damage: 1 }) },
  attributes: { size: UnitSize.Prop, health: 1 },
  poses: { Flying: { anchor: 10, hurt: PEBBLE_BODY }, Tumbling: { anchor: 10, hurt: PEBBLE_BODY } },
  unit: ({ poses, hits }) => {
    const moves = {
      pebble: {
        flight: step(poses.Flying, { unitsPerSecond: 180 }),
        hit: hits.pebble,
      },
      tumblingPebble: {
        flight: step(poses.Tumbling, { unitsPerSecond: 180 }),
        hit: hits.pebble,
      },
    };

    return (game, state) => {
      const base = projectile(game, state);

      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.flyUntilHit(moves.pebble),
        [TUMBLE]: () => actor.flyUntilHit(moves.tumblingPebble),
      };
      const actor = Object.assign(base, { starts });

      return actor;
    };
  },
});

/** The lurker brings its own pictures, attacks and moves into any street. */
export const lurker = enemy({
  pictures,
  name: 'lurker',
  hits: { pounce: hit(Impact.Knockdown, { height: 40, near: 10, far: 60, damage: 2 }) },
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
  attributes: { timeoutMilliseconds: 17778 },
  enters: { right: {} },
  companions: [pebble],

  unit: ({ poses, hits }) => {
    const moves = {
      crawl: {
        stride: [
          step(poses.CrawlWide, { milliseconds: 111, ground: true, unitsPerSecond: 54 }),
          step(poses.CrawlMid, { milliseconds: 111 }),
          step(poses.CrawlLow, { milliseconds: 111 }),
        ],
      },
      throwPebble: {
        windUp: step(poses.CrawlLow, { milliseconds: 167, stop: true }),
        release: step(poses.Pounce, { milliseconds: 167 }),
        pebble: {
          kind: pebble.name,
          behavior: TUMBLE,
          xOffset: 24,
          yOffset: 20,
          inheritFacing: true,
        },
        recover: step(poses.CrawlMid, { milliseconds: 111 }),
      },
      pounce: {
        crouch: step(poses.CrawlLow, { milliseconds: 111, ground: true, stop: true }),
        // eslint-disable-next-line names/no-magic-numbers -- the height gained on each update of the leap
        leap: [10, 6, 2, -2, -6, -10].map((shift) =>
          step(poses.Pounce, { shift, unitsPerSecond: 144 }),
        ),
        land: step(poses.CrawlWide, { milliseconds: 167, ground: true, stop: true }),
      },
      stagger: [step(poses.Stagger, { milliseconds: 333, stop: true })],
      burrow: [
        step(poses.Burrow, { milliseconds: 222, stop: true }),
        step(poses.Down, { milliseconds: 222, stop: true }),
      ],
    };

    return fighter((base) => {
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
      };
      const originalAnswerToImpact = base.answerToImpact;
      const actor = Object.assign(base, {
        blowsTaken: 0,
        starts,

        answerToImpact(impact: Impact): ActionSelection | undefined {
          actor.blowsTaken++;

          if (actor.blowsTaken === 1) {
            return actor.reaction(() => actor.staggered(), 'stagger');
          }

          return originalAnswerToImpact(impact);
        },

        *whenTimedOut(): UnitSequence {
          yield* actor.burrowAway();
        },

        *staggered(): UnitSequence {
          yield* actor.presentFrames(moves.stagger);
          yield actor.refresh();
        },

        *burrowAway(): UnitSequence {
          yield* actor.presentFrames(moves.burrow);
          yield actor.remove();
        },

        *approach(): UnitSequence {
          actor.face('partner');
          actor.react('interruptible', {
            when: () => actor.horizontalPlayerDistance() < lurkerTuning.pounceRange,
            play: () => actor.pounce(),
          });
          actor.react('always', {
            when: () => actor.horizontalPlayerDistance() < lurkerTuning.throwRange,
            play: () => actor.pebbleThrow(),
          });

          for (;;) {
            yield* actor.presentFrames(moves.crawl.stride);
          }
        },

        *pebbleThrow(): UnitSequence {
          yield actor.presentFrame(moves.throwPebble.windUp);
          yield actor.presentFrame(moves.throwPebble.release);
          actor.launch(moves.throwPebble.pebble);
          yield actor.presentFrame(moves.throwPebble.recover);
          yield actor.refresh();
        },

        *pounce(): UnitSequence {
          yield actor.presentFrame(moves.pounce.crouch);
          // With the priority of a jump: it does not cut across one, nor one across it.
          actor.sound(pounceSound, SoundPriority.jump, 'the lurker pounces');
          yield* actor.presentFrames(moves.pounce.leap);
          actor.strike(hits.pounce);
          yield actor.presentFrame(moves.pounce.land);

          if (actor.chance(lurkerTuning.pounceAgainPercent)) {
            yield actor.refresh();
          }

          yield actor.remove();
        },
      });

      return actor;
    });
  },
});
