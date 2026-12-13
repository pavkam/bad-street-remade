/** Legacy callback status exists only at the original-format verification boundary. */
export * from '../../../src/game/game-rules.js';
export enum CallbackStatus {
  Enabled = 0,
  Disabled = 255,
}
export function decodeCallbackStatus(value: number): CallbackStatus {
  return value < 128 ? CallbackStatus.Enabled : CallbackStatus.Disabled;
}

export const EntityCommand = {
  Death: 3,
  Timeout: 7,
  NoRequest: 0x7f,
  Immediate: 0x80,
} as const;
export type CommandRequest =
  | {
      kind: 'none';
    }
  | {
      kind: 'interrupt';
      command: number;
    }
  | {
      kind: 'forced';
      command: number;
    };
export function decodeCommandRequest(value: number): CommandRequest {
  if (value === EntityCommand.NoRequest) {
    return { kind: 'none' };
  }

  return value < EntityCommand.NoRequest
    ? { kind: 'interrupt', command: value }
    : { kind: 'forced', command: value & ~EntityCommand.Immediate };
}

export const ResourceId = { TilePatterns: 1, Splash: 3, IntroTiles: 4 } as const;
export type ResourceId = (typeof ResourceId)[keyof typeof ResourceId];
