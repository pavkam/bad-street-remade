import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { letGo, settle, stillAsked } from './attack.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** How far the target is swung. */
const SWING_SHIFT = 18;

/** Strikes once, then swings the target to and fro for as long as the order stands. */
export function* repeatedStrike(player: PlayerUnit): UnitSequence {
  player.face('forward');
  yield player.presentFrame(step(poses.StrikeExtended));

  if (!player.strike(repeatedStrike.hit)) {
    yield* settle(player);

    return;
  }

  yield* swing(player, { windUp: 222, swing: 222, recover: 222 });

  for (;;) {
    player.face('forward');
    yield player.presentFrame(step(poses.StrikeRecoil, { milliseconds: 111 }));

    if (!stillAsked(player)) {
      break;
    }

    yield* swing(player, { windUp: 56, swing: 167, recover: 111 });

    if (!stillAsked(player)) {
      break;
    }

    yield player.presentFrame(step(poses.StrikeRecoil));
  }

  letGo(player);
  yield player.presentFrame(step(poses.StrikeRecoil, { milliseconds: 111 }));
  yield player.presentFrame(step(poses.Ready, { milliseconds: 111 }));
  yield player.refresh();
}

/** One swing, each part held for the given milliseconds: wind up, swing, recover facing back. */
function* swing(
  player: PlayerUnit,
  duration: {
    readonly windUp: number;
    readonly swing: number;
    readonly recover: number;
  },
): UnitSequence {
  yield player.presentFrame(step(poses.StrikeRecoil, { milliseconds: duration.windUp }));
  player.nudge(SWING_SHIFT);
  yield player.presentFrame(step(poses.StrikeRaised, { milliseconds: duration.swing }));
  player.face('backward');
  player.nudge(-SWING_SHIFT);
  yield player.presentFrame(step(poses.StrikeRecoil, { milliseconds: duration.recover }));
}

repeatedStrike.hit = hit(Impact.HeldStrike, { height: 62, near: 50, far: 90, contactAhead: 48 });
