/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/audio/tracks.js';
export const resetVoiceParameters = (game, ...args) => game.audio.resetVoiceParameters(...args);
export const resetSoundTrack = (game, ...args) => game.audio.resetSoundTrack(...args);
export const resetSoundTracksInSelectedRange = (game, ...args) =>
  game.audio.resetSoundTracksInSelectedRange(...args);
export const loadSoundInstrumentDefinition = (game, ...args) =>
  game.audio.loadSoundInstrumentDefinition(...args);
export const readPitch = (game, ...args) => game.audio.readPitch(...args);
export const writePitch = (game, ...args) => game.audio.writePitch(...args);
export const advanceSoundPitchGlide = (game, ...args) => game.audio.advanceSoundPitchGlide(...args);
export const stepSoundPitchVibrato = (game, ...args) => game.audio.stepSoundPitchVibrato(...args);
export const initializeVibratoHalfCycle = (game, ...args) =>
  game.audio.initializeVibratoHalfCycle(...args);
export const advanceSoundPitchVibrato = (game, ...args) =>
  game.audio.advanceSoundPitchVibrato(...args);
export const restartPitchVibratoWhenTargetChanges = (game, ...args) =>
  game.audio.restartPitchVibratoWhenTargetChanges(...args);
export const updateTrackPitchModulation = (game, ...args) =>
  game.audio.updateTrackPitchModulation(...args);
export const initializeSoundSequenceTracks = (game, ...args) =>
  game.audio.initializeSoundSequenceTracks(...args);
export const advanceSoundTrackNotePattern = (game, ...args) =>
  game.audio.advanceSoundTrackNotePattern(...args);
export const advanceSoundTrackCommands = (game, ...args) =>
  game.audio.advanceSoundTrackCommands(...args);
export const advanceSoundSequencer = (game, ...args) => game.audio.advanceSoundSequencer(...args);
