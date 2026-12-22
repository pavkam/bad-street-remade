// A worked example of docs/authoring-enemies.md: an enemy of its own, written in TypeScript. The Lurker
// crawls at the player, throws pebbles from afar (each enters with a start only this enemy knows),
// pounces when close, shrugs off a first blow and falls to a second, and burrows away when its time
// is up. Its pictures are copies of shipped ones under new names (examples/lurker/pictures). The
// street it appears in is street.ts; page.ts plays both in a page of their own.
import burrow from './pictures/lurker/burrow.png';
import crawlLow from './pictures/lurker/crawl-low.png';
import crawlMid from './pictures/lurker/crawl-mid.png';
import crawlWide from './pictures/lurker/crawl-wide.png';
import down from './pictures/lurker/down.png';
import flinch from './pictures/lurker/flinch.png';
import pounce from './pictures/lurker/pounce.png';
import stagger from './pictures/lurker/stagger.png';
import { type ActionSelection, SpawnBehavior, type Starts } from 'badstr/units/action.js';
import { hit } from 'badstr/units/hit.js';
import { Impact } from 'badstr/units/impact.js';
import { pebble, TUMBLE } from './pebble.js';
import { fighter } from 'badstr/units/enemies/fighter.js';
import { enemy } from 'badstr/units/declaration.js';
import { step } from 'badstr/units/shared/frames.js';
import { type Cue, play, track } from 'badstr/audio/index.js';
import { renderScore } from 'badstr/audio/performance.js';
import { RECORDING_RATE } from 'badstr/audio/recording.js';
import { HIT } from 'badstr/sounds/effects/cue.js';
import type { UnitSequence } from 'badstr/units/unit-script.js';

/** The pounce: a low growl that rises. */
const growl = track([
  function* () {
    const vibrato = { depth: 40, periodMs: 167, pull: 6 } as const;

    yield play('C2', 167, { vibrato });
    yield play('G2', 333, { vibrato });
  },
]);

/** The growl has no recording: its samples are worked out when it first sounds. */
export const pounceSound: Cue = {
  name: 'pounce',
  ...HIT,
  samples: () => renderScore(growl, { waves: ['square'] }, RECORDING_RATE),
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

/** The lurker brings its own pictures, attacks and moves into any street. */
export const lurker = enemy({
  pictures: {
    burrow,
    'crawl-low': crawlLow,
    'crawl-mid': crawlMid,
    'crawl-wide': crawlWide,
    down,
    flinch,
    pounce,
    stagger,
  },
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
          actor.sound(pounceSound, 'the lurker pounces');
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
