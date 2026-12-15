import { SpawnPreset } from '../game/entities/spawn-presets.js';

export const cast = {
  leftFacingMafioso: SpawnPreset.MafiosoA,
  rightFacingMafioso: SpawnPreset.MafiosoB,
  leftFacingGranny: SpawnPreset.GrannyA,
  rightFacingGranny: SpawnPreset.GrannyB,
  scalper: SpawnPreset.Scalper,
  gorilla: SpawnPreset.Gorilla,
  fatty: SpawnPreset.Fatty,
  karateGuy: SpawnPreset.KarateGuy,
  bulldog: SpawnPreset.Bulldog,
  basketBaller: SpawnPreset.BasketBaller,
  motorcyclist: SpawnPreset.Motorcyclist,
} as const;
