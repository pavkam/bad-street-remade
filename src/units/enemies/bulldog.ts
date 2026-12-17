import type { BlowPrice } from '../../combat/index.js';
import { UnitKind } from '../kinds.js';
import { bulldogAttack } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import { type ActionSelection, SpawnBehavior } from '../action.js';
import { Impact } from '../../combat/impact.js';
import type { Starts, UnitSequence } from '../unit.js';
import { Fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit, InteractionId } from '../../combat/hits.js';
import { knockedBack } from './reactions/knockback.js';
import { Band, body, Span } from '../shared/bodies.js';
import { hop, step } from '../shared/frames.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** Every pose is hit in the same place; only the drawing differs. */
const BODY = { anchor: 48, hurt: body(Span.broad, Band.low) } as const;

const sheet = poseSheet(
  'bulldog',
  {
    SitWide: { ...BODY, bearing: 4 },
    SitUpright: { ...BODY, bearing: 6 },
    CrouchWide: { ...BODY, bearing: 4, picture: 'SitWide' },
    CrouchUpright: { ...BODY, bearing: 6, picture: 'SitUpright' },
    Leap: { ...BODY, bearing: 4 },
    Grounded: { ...BODY, bearing: 2 },
    Bark: { ...BODY, bearing: 6 },
    CrouchTurn: { ...BODY, bearing: 4 },
    FaceFront: { ...BODY, bearing: 4 },
    Hidden: { ...BODY, picture: null },
  },
  {
    stance: 'SitWide',
    walkSecond: 'SitUpright',
    walkThird: 'CrouchWide',
    recoil: 'Leap',
    grounded: 'Grounded',
    reel: 'Bark',
    head: 'FaceFront',
    flinch: 'Hidden',
  },
);
const { poses } = sheet;

/** How often, in percent, he skips the barking and the turning on the spot after a leap. */
const SKIP_BARK_PERCENT = 75;
const BARKS = 5;
/** The kick that sends him away for good. */
const KICKED_AWAY: BlowPrice = { stamina: 3, score: 50 };
/** The leap's height gained in each frame: he rises, hangs at the top (0), then falls. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the original's heights, one per frame
const LEAP = [9, 7, 5, 1, 0, -1, -5, -7] as const;

/** Trots up to the player, leaps and bites; now and then he stops to bark. */
class Bulldog extends Fighter {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.approach(),
  };

  /** He cannot be lifted, and a knockback sends him away for good. */
  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Lift:
        return undefined;
      case Impact.Knockback:
        return this.reaction(this.timeoutKnockback.bind(this), 'impact:Knockback');
      default:
        return super.impactResponse(impact);
    }
  }

  protected *timeoutKnockback(): UnitSequence {
    this.timeOut();
    this.payBlow(KICKED_AWAY);
    this.face('attacker');
    yield* knockedBack(this);
  }

  private timeOut(): void {
    this.state.timeout.passed = true;
  }

  protected *approach(): UnitSequence {
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.nearAttack(),
    });

    for (;;) {
      yield* this.hop();
      this.face('partner');
    }
  }

  protected *hop(): UnitSequence {
    this.face('forward');
    yield this.presentFrame(step(poses.SitWide, { hold: 2, speed: 4.5 }));
    yield* this.presentFrames(hop([2, 1]).map((shift) => step(poses.SitUpright, { shift })));
    yield this.presentFrame(step(poses.SitWide, { hold: 2 }));
  }

  protected *nearAttack(): UnitSequence {
    yield this.presentFrame(step(poses.SitUpright, { ground: true }));
    yield* this.leapAttack();

    if (!this.chance(SKIP_BARK_PERCENT)) {
      yield* this.soundAttack();
      yield* this.standingAttack();
      yield* this.standingAttack();
    }

    yield this.refresh();
  }

  protected *leapAttack(): UnitSequence {
    yield this.presentFrame(step(poses.Leap, { shift: 11, speed: 7.5 }));
    this.biteInFlight();
    yield* this.presentFrames(LEAP.map((shift) => step(poses.Leap, { shift })));
    this.stopReaction('interruptible');
    yield this.presentFrame(step(poses.SitWide, { shift: -11 }));
    yield this.presentFrame(step(poses.SitWide, { hold: 3, shift: -9 }));
  }

  /** Each frame of the leap tries to bite; the leap goes on where it was when nothing is in reach. */
  private biteInFlight(): void {
    this.react(
      'interruptible',
      () => true,
      { create: () => this.linkedAttack() },
      { setAside: true },
    );
  }

  protected *linkedAttack(): UnitSequence {
    if (!this.strike({ definition: InteractionId.Bite, contactAhead: null })) {
      this.biteInFlight();
      yield this.resume();

      return;
    }

    yield this.presentFrame(step(poses.SitWide, { ground: true }));
    this.face('reverse');
    yield* this.hop();
    yield* this.hop();
    yield this.refresh();
  }

  protected *soundAttack(): UnitSequence {
    const barks = this.countedPasses(BARKS);

    do {
      this.sound(bulldogAttack, SoundPriority.bark, 'the bulldog barks');
      yield this.presentFrame(step(poses.SitUpright, { hold: 3, stop: true }));
      yield this.presentFrame(step(poses.Bark, { hold: 3 }));
    } while (barks.another());
  }

  /** Turns on the spot: scoots one way, looks up, scoots back. */
  protected *standingAttack(): UnitSequence {
    const turn = step(poses.CrouchTurn, { hold: 2, stop: true });
    const scoot = [
      step(poses.SitWide, { hold: 2, speed: 1.5 }),
      step(poses.SitUpright, { hold: 2 }),
    ];

    yield this.presentFrame(turn);
    this.face('reverse');
    yield* this.presentFrames(scoot);
    yield this.presentFrame(step(poses.FaceFront, { hold: 2, stop: true }));
    this.face('reverse');
    yield* this.presentFrames(scoot);
    yield this.presentFrame(turn);
    this.face('reverse');
  }
}

/** The bulldog trots in from the left edge, bites, and gives up after a while. */
export const bulldog = enemy({
  name: UnitKind.Bulldog,
  attributes: { health: 5, timeoutFrames: 480, answersHoldWithBubble: true },
  poses: sheet,
  enters: { left: {} },
  hits: {
    [InteractionId.Bite]: hit(Impact.Combination, { height: 26, near: 14, far: 40, damage: 3 }),
  },
  unit: () => Bulldog,
});
