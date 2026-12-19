import type { PlayerUnit } from '../player.js';
import { lieDead, stayDown } from './reaction.js';
import { knockdown } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { Interruption } from '../../state.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;
const KNOCKDOWN_POSE_MS = 222;

/** The fall of a heavy blow: the height gained (negative is a drop) in each update of the arc. */
/* eslint-disable @typescript-eslint/no-magic-numbers -- heights, one per frame */
const BACK_RISE = [16, 8, 5] as const;
const SEATED_ARC = [3, 1, 0, -1, -3, -5, -8, -16] as const;
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** A heavy blow throws the player along an arc; the fall is fatal without stamina. */
export function* heavyKnockdown(player: PlayerUnit): UnitSequence {
  player.setInterruption(Interruption.ByNothing);
  player.face('attacker-direction');
  player.loseStamina(player.game.rules.player.knockdownStamina);
  yield player.presentFrame(step(poses.FallingBack, { ground: true, unitsPerSecond: 81 }));
  yield* player.presentFrames(BACK_RISE.map((shift) => step(poses.FallingBack, { shift })));
  yield* player.presentFrames(
    SEATED_ARC.map((shift, index) =>
      step(poses.FallingSeated, {
        shift,
        ...(index === SEATED_ARC.length - 1 ? { stop: true } : {}),
      }),
    ),
  );

  if (player.isStaminaDepleted()) {
    player.sound(knockdown, SoundPriority.finish, 'the player goes down');
    yield* lieDead(player);

    return;
  }

  yield* stayDown(player, player.game.rules.player.lieDownMilliseconds, KNOCKDOWN_POSE_MS);
  yield player.refresh();
}
