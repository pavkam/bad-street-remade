import { ASSET_ACTION_CHANNELS } from '../../data/entity-rules.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import type { GameComponents } from '../components.js';

export interface AssetActionAssignment {
  action: number;
  channels: readonly number[];
  shortBank: boolean;
}
/** AssetActions owns this subsystem's values and operations. */
export class AssetActions {
  constructor(readonly game: GameComponents) {}
  /** Four original channel entries select their own action-data banks. */
  configureEntityAssetAndActions(variant: number, roleOrAction: number): AssetActionAssignment {
    const action =
      (roleOrAction & BYTE_HIGH_BIT
        ? roleOrAction
        : requiredAt(this.game.definitions.roles, roleOrAction & BYTE_MASK).defaultAction) & 127;
    let cursor = ((variant & BYTE_MASK) * 4) & BYTE_MASK;
    let shortBank = false;
    const channels: number[] = [];

    this.game.renderer.workspace.sourceOrOverlay =
      (this.game.renderer.workspace.sourceOrOverlay & 65280) | 3;

    for (let entry = 0; entry < 4; entry++) {
      const channel = requiredAt(
        requiredAt(ASSET_ACTION_CHANNELS, Math.floor(cursor / 4)),
        cursor % 4,
      );

      if (channel & BYTE_HIGH_BIT) {
        return { action, channels, shortBank: false };
      }

      channels.push(channel);

      if (channel < 4) {
        this.game.renderer.spriteChoices[channel] = action & 255;
      } else if (channel < 12) {
        this.game.renderer.spriteActions[channel - 4] = action & 255;

        if (channel < 8) {
          this.game.renderer.spriteActions[channel] = action & 255;
          this.game.renderer.spriteChoices[channel] = action & 255;
        }
      } else {
        this.game.renderer.spriteActions[channel - 12] = action & 255;
      }

      shortBank = channel < 8;
      cursor = (cursor + 1) & BYTE_MASK;
      this.game.renderer.workspace.sourceOrOverlay =
        (this.game.renderer.workspace.sourceOrOverlay & 65280) |
        (((this.game.renderer.workspace.sourceOrOverlay & 255) - 1) & BYTE_MASK);
    }

    return { action, channels, shortBank };
  }
}
