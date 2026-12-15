import { SpawnPreset } from '../game/entities/spawn-presets.js';

export const cast = {
  leftFacingMafioso: SpawnPreset.MafiosoFromRight,
  rightFacingMafioso: SpawnPreset.MafiosoFromLeft,
  leftFacingGranny: SpawnPreset.GrannyFromRight,
  rightFacingGranny: SpawnPreset.GrannyFromLeft,
  scalper: SpawnPreset.Scalper,
  gorilla: SpawnPreset.Gorilla,
  fatty: SpawnPreset.Fatty,
  karateGuy: SpawnPreset.KarateGuy,
  bulldog: SpawnPreset.Bulldog,
  basketBaller: SpawnPreset.BasketBaller,
  motorcyclist: SpawnPreset.Motorcyclist,
} as const;
