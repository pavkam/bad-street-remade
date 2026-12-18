import { hit } from '../../../combat/index.js';
import { Impact } from '../../impact.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** How far the target is swung. */
const SWING_SHIFT = 18;

/** Strikes once, then swings the target to and fro for as long as the order stands. */
export class RepeatedStrike extends Attack {
  static readonly hit = hit(Impact.HeldStrike, { height: 62, near: 50, far: 90, contactAhead: 48 });

  override *perform(): UnitSequence {
    this.player.face('forward');
    yield this.show(poses.StrikeExtended);

    if (!this.player.strike(RepeatedStrike.hit)) {
      yield* this.settle();

      return;
    }

    yield* this.swing({ windUp: 4, swing: 4, recover: 4 });

    for (;;) {
      this.player.face('forward');
      yield this.show(poses.StrikeRecoil, { hold: 2 });

      if (!this.stillAsked()) {
        break;
      }

      yield* this.swing({ windUp: 1, swing: 3, recover: 2 });

      if (!this.stillAsked()) {
        break;
      }

      yield this.show(poses.StrikeRecoil);
    }

    this.letGo();
    yield this.show(poses.StrikeRecoil, { hold: 2 });
    yield this.show(poses.Ready, { hold: 2 });
    yield this.player.refresh();
  }

  /** One swing, each part held for so many frames: wind up, swing, recover facing back. */
  private *swing(hold: {
    readonly windUp: number;
    readonly swing: number;
    readonly recover: number;
  }): UnitSequence {
    yield this.show(poses.StrikeRecoil, { hold: hold.windUp });
    this.player.nudge(SWING_SHIFT);
    yield this.show(poses.StrikeRaised, { hold: hold.swing });
    this.player.face('backward');
    this.player.nudge(-SWING_SHIFT);
    yield this.show(poses.StrikeRecoil, { hold: hold.recover });
  }
}
