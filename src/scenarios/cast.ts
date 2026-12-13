import { SpawnPreset } from '../game/entities/spawn_presets.js';

export const cast = {
  leftFacingMafioso: SpawnPreset.MafiosoA,
  rightFacingMafioso: SpawnPreset.MafiosoB,
  leftFacingGranny: SpawnPreset.GrannyA,
  rightFacingGranny: SpawnPreset.GrannyB,
  scalper: SpawnPreset.Scalper,
  gorilla: SpawnPreset.Gorilla,
  karateGuy: SpawnPreset.KarateGuy,
  bulldog: SpawnPreset.Bulldog,
} as const;
