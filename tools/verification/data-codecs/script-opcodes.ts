export const ActionOpcode = {
  /** Select a sound only when its table priority exceeds the current sequence. A high-bit operand equal to the current selector avoids retriggering. */
  SelectSoundPriority: 0x61,
  /** Sample the byte RNG with bound 200. If sample >= threshold, follow the next near pointer; otherwise skip the pointer. */
  RandomBranch: 0x62,
  /** Install the second callback and its replacement script. */
  InstallCallbackB: 0x63,
  /** Adjust horizontal motion using the linked entity; leave the lookahead byte unconsumed. */
  AdjustLinkedGeometry: 0x64,
  /** Add two packed-decimal score bytes and continue with the selected entity. */
  AddBcdScore: 0x65,
  /** Subtract health and clamp underflow to zero. */
  SubtractHealth: 0x66,
  /** Release the asset and remove this entity from the active pool. */
  RemoveEntity: 0x67,
  /** Try the requested or saved asset; branch to the fallback script on failure. */
  ReplaceAssetOrBranch: 0x68,
  /** Resume the interrupted script and its saved command. */
  RestoreInterruptedScript: 0x69,
  /** Save one return position per entity and enter another script. */
  CallScriptSingleReturn: 0x6a,
  /** Resume the one saved script position. */
  ReturnScriptSingleReturn: 0x6b,
  /** Install the first callback and its replacement script. */
  InstallCallbackA: 0x6c,
  /** The operand selects which callback bank to disable. */
  DisableCallbackBank: 0x6d,
  /** Skip the pointer when the last callback decision was true; otherwise follow it. */
  BranchOnSavedCallbackDecision: 0x6e,
  /** Call the selected callback, save its decision and follow the pointer when true. */
  CallCallbackAndBranch: 0x6f,
  /** Call the named function selected by the encoded callback token. */
  CallCallback: 0x70,
  /** Clear the current entity link state. */
  ClearLinkState: 0x71,
  /** Follow the pointer when the linked state has its high marker set. */
  BranchOnLinkedState: 0x72,
  /** Request a command in other eligible entities and record their source link. */
  BroadcastLinkCommand: 0x73,
  /** Set which action requests may interrupt the current script. */
  SetActionMode: 0x74,
  /** Allocate and position a linked entity; follow the fallback pointer on failure. */
  SpawnLinkedEntity: 0x75,
  /** Find an eligible interaction target and record its relationship and command. */
  LinkSelectedEntity: 0x76,
  /** Follow the pointer when the current and previous commands match. */
  BranchIfCommandEqual: 0x77,
  /** Apply a horizontal displacement relative to facing and restart the frame phase. */
  AddFacingRelativeHorizontalDelta: 0x78,
  /** Set facing/direction using a small operand or special FA..FF cases involving saved or linked state. Reset frame phase. */
  SetFacingMode: 0x79,
  /** Initialize the loop count once, then repeat while the command matches and the count remains. */
  CountedBranchWhileCommandEqual: 0x7a,
  /** Initialize and decrement a repeat count, preserving the high-bit initial-count behavior. */
  CountedBranch: 0x7b,
  /** Replace the current script with the next encoded pointer. */
  JumpScript: 0x7c,
  /** An unchanged command continues decoding. A changed command refreshes command/facing and selects an action script. */
  ContinueIfCommandEqual: 0x7d,
  /** Follow the pointer when the sampled command includes the attack bit. */
  BranchIfFire: 0x7e,
  /** Refresh command/facing and select an action; both original branches have the same effect. */
  RefreshCommandAction: 0x7f,
} as const;
export type ActionOpcode = (typeof ActionOpcode)[keyof typeof ActionOpcode];
export const StageOpcode = {
  /** Increment the current difficulty. */
  IncrementDifficulty: 0xf3,
  /** Set the position operand used by subsequent spawn descriptors. */
  SetSpawnPosition: 0xf4,
  /** Save current progress for relative waits and branches. */
  SnapshotProgress: 0xf5,
  /** Add to saved progress with byte wrap; branch and yield until progress passes the threshold. */
  RelativeProgressBranch: 0xf6,
  /** Retry the same wait until progress passes the saved-relative threshold. */
  RelativeProgressWait: 0xf7,
  /** Resume the one saved stage-stream position. */
  ReturnSavedStageStream: 0xf8,
  /** Save the return position and follow a stream pointer, including the original cursor-wrap quirk. */
  CallStageStream: 0xf9,
  /** Branch and yield until progress passes the absolute threshold. */
  AbsoluteProgressBranch: 0xfa,
  /** Threshold >= progress yields without consuming the operand; otherwise advance. */
  AbsoluteProgressWait: 0xfb,
  /** Trigger matching eligible opponents; a high-bit selector matches every kind. */
  TriggerEntityKind: 0xfc,
  /** Branch and yield while eligible opponents remain, optionally restricted to one descriptor kind. */
  BranchWhileEntitiesRemain: 0xfd,
  /** Set the stage-stream marker consumed by completion handling. */
  SetStageStreamMarker: 0xfe,
  /** Mark spawning complete and retain the current stream position. */
  FinishSpawnStream: 0xff,
} as const;
export type StageOpcode = (typeof StageOpcode)[keyof typeof StageOpcode];
const ACTION_OPCODES: ReadonlySet<number> = new Set(Object.values(ActionOpcode));
const STAGE_OPCODES: ReadonlySet<number> = new Set(Object.values(StageOpcode));

export function isActionOpcode(value: number): value is ActionOpcode {
  return ACTION_OPCODES.has(value);
}

export function isStageOpcode(value: number): value is StageOpcode {
  return STAGE_OPCODES.has(value);
}
