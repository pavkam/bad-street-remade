export const StageData = {
  LocalCursor: 0x1052,
  SavedReturn: 0x1053,
  BlockingSpawn: 0x1055,
  SpawnPosition: 0x1056,
  PendingDescriptor: 0x1057,
  ProgressSnapshot: 0x1125,
  Difficulty: 0x7620,
  StreamMarker: 0x7588,
  Finished: 0x7597,
} as const;
export const ScriptData = {
  CallbackDecision: 0x4cb5,
  ActionDirectory: 0x4f50,
  ActionDirectoryHigh: 0x4f51,
  InteractionActions: 0x4427,
  CallbackTokenLow: 0x77be,
  CallbackTokenHigh: 0x77c8,
  CallbackReplacementLow: 0x77d2,
  CallbackReplacementHigh: 0x77dc,
  InterruptedScriptHigh: 0x77f5,
  SavedScriptReturnHigh: 0x77ff,
  InterruptedCommand: 0x782c,
} as const;
export const ResourceData = {
  DestinationPages: 0x840b,
  FilenameLengths: 0x8412,
  FilenamePointers: 0x8419,
  ErrorMessage: 0x88db,
} as const;
export const InputData = {
  DemoMasks: 0x4152,
  DemoDurations: 0x4162,
  PollingRandomByte: 0x8548,
  ScanMappings: 0x8fbc,
  ScanMappingMasks: 0x8fbd,
  MappingCount: 6,
  MappingStride: 2,
} as const;
export const VideoTables = {
  WorkRowAddresses: 0x873d,
  SpanEdgeMasks: 0x96e9,
  EgaSpriteColors: 0x96f1,
  CgaSpanPatterns: 0x9701,
} as const;
