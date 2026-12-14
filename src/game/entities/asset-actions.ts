import { ASSET_ACTION_CHANNELS } from '../../data/entity-rules.js';
import { BYTE_MASK, requiredAt } from '../encoding.js';
import type { GameComponents } from '../components.js';

export interface AssetActionAssignment {
  action: number;
  channels: readonly number[];
  shortBank: boolean;
}

/** A role or action argument with this bit set is an action number rather than a role. */
const DIRECT_ACTION_FLAG = 0x80;
/** Actions use seven bits. */
const ACTION_MASK = 0x7f;
/** Each variant lists up to this many sprite channels in the channel table. */
const CHANNELS_PER_VARIANT = 4;
/** A channel with this bit set ends a variant's list. */
const END_OF_CHANNELS_FLAG = 0x80;
/**
 * Sprite channels select which action each drawn region uses. Channels 0 to 3 set the choice
 * only; 4 to 11 set the action of region `channel - 4` (and, below 8, the channel's own action
 * and choice); 12 to 15 set the action of region `channel - 12`.
 */
const FIRST_ACTION_CHANNEL = 4;
const FIRST_BANK_CHANNEL = 8;
const FIRST_HIGH_ACTION_CHANNEL = 12;

/** AssetActions owns this subsystem's values and operations. */
export class AssetActions {
  constructor(readonly game: GameComponents) {}
  /** Four original channel entries select their own action-data banks. */
  configureEntityAssetAndActions(variant: number, roleOrAction: number): AssetActionAssignment {
    const action =
      (roleOrAction & DIRECT_ACTION_FLAG
        ? roleOrAction
        : requiredAt(this.game.definitions.roles, roleOrAction & BYTE_MASK).defaultAction) &
      ACTION_MASK;
    let cursor = ((variant & BYTE_MASK) * CHANNELS_PER_VARIANT) & BYTE_MASK;
    let shortBank = false;
    const channels: number[] = [];

    for (let entry = 0; entry < CHANNELS_PER_VARIANT; entry++) {
      const channel = requiredAt(
        requiredAt(ASSET_ACTION_CHANNELS, Math.floor(cursor / CHANNELS_PER_VARIANT)),
        cursor % CHANNELS_PER_VARIANT,
      );

      if (channel & END_OF_CHANNELS_FLAG) {
        return { action, channels, shortBank: false };
      }

      channels.push(channel);

      if (channel < FIRST_ACTION_CHANNEL) {
        this.game.renderer.spriteChoices[channel] = action;
      } else if (channel < FIRST_HIGH_ACTION_CHANNEL) {
        this.game.renderer.spriteActions[channel - FIRST_ACTION_CHANNEL] = action;

        if (channel < FIRST_BANK_CHANNEL) {
          this.game.renderer.spriteActions[channel] = action;
          this.game.renderer.spriteChoices[channel] = action;
        }
      } else {
        this.game.renderer.spriteActions[channel - FIRST_HIGH_ACTION_CHANNEL] = action;
      }

      shortBank = channel < FIRST_BANK_CHANNEL;
      cursor = (cursor + 1) & BYTE_MASK;
    }

    return { action, channels, shortBank };
  }
}
