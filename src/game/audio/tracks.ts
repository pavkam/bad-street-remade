import {
  MODULATION_CLEAR_MASKS,
  MODULATION_SET_MASKS,
  NOTE_DURATIONS,
  NOTE_PITCHES,
} from '../../data/sound-tables.js';
import { type PatternEvent, SOUND_SEQUENCES, type SoundCommand } from '../../data/music.js';

type PitchField = 'pitch' | 'targetPitch' | 'vibratoPitch';

import { SoundSequence } from '../game-rules.js';
import {
  BYTE_HIGH_BIT,
  BYTE_MASK,
  HIGH_NIBBLE_MASK,
  LOW_NIBBLE_MASK,
  requiredAt,
  WORD_MASK,
} from '../encoding.js';
import type { GameComponents } from '../components.js';

/** GameAudio owns this subsystem's values and operations. */
/** Composite SoundTrack state; original encodings are decoded at the format boundary. */
export interface SoundTrack {
  pitch: number;
  targetPitch: number;
  gate: number;
  envelopeAttack: number;
  envelopeDecay: number;
  envelopePhase: number;
  instrumentParameter4: number;
  instrumentParameter5: number;
  volume: number;
  noise: number;
  glideEnabled: number;
  glideStep: number;
  octaveOffset: number;
  vibratoEnabled: number;
  vibratoGated: number;
  vibratoStep: number;
  vibratoPeriod: number;
  status: number;
  commandCursor: number;
  patternPending: number;
  patternCursor: number;
  noteTicks: number;
  releaseTicks: number;
  noteFlags: number;
  octave: number;
  note: number;
  tickCountdown: number;
  envelopeCounter: number;
  volumeCounter: number;
  attackCounter: number;
  decayCounter: number;
  loopCounter: number;
  vibratoDirection: number;
  vibratoRestart: number;
  lastTargetLow: number;
  vibratoPitch: number;
  vibratoTicks: number;
  commandStream: readonly SoundCommand[];
  pattern: readonly PatternEvent[];
}
/** Composite SpeakerVoice state; original encodings are decoded at the format boundary. */
export interface SpeakerVoice {
  countdown: number;
  frequencyHz: number;

  cachedPitch: number;
}
export interface SynthVoice {
  pitch: number;
  attack: number;
  decay: number;
  control: number;
  volume: number;
  noise: number;
}
export class GameAudio {
  soundSequence = 0;
  initializedSoundSequence = 0;
  soundEnabled = 0;
  musicEnabled = 0;
  soundTrackHigh = 0;
  soundTrackLow = 0;
  activeSoundTrackCounter = 0;
  speakerVoiceCursor = 0;
  tracks: SoundTrack[] = Array.from({ length: 6 }, () => ({
    pitch: 0,
    targetPitch: 0,
    gate: 0,
    envelopeAttack: 0,
    envelopeDecay: 0,
    envelopePhase: 0,
    instrumentParameter4: 0,
    instrumentParameter5: 0,
    volume: 0,
    noise: 0,
    glideEnabled: 0,
    glideStep: 0,
    octaveOffset: 0,
    vibratoEnabled: 0,
    vibratoGated: 0,
    vibratoStep: 0,
    vibratoPeriod: 0,
    status: 0,
    commandCursor: 0,
    patternPending: 0,
    patternCursor: 0,
    noteTicks: 0,
    releaseTicks: 0,
    noteFlags: 0,
    octave: 0,
    note: 0,
    tickCountdown: 0,
    envelopeCounter: 0,
    volumeCounter: 0,
    attackCounter: 0,
    decayCounter: 0,
    loopCounter: 0,
    vibratoDirection: 0,
    vibratoRestart: 0,
    lastTargetLow: 0,
    vibratoPitch: 0,
    vibratoTicks: 0,
    commandStream: [],
    pattern: [],
  }));

  voices: SpeakerVoice[] = Array.from({ length: 3 }, () => ({
    countdown: 0,
    frequencyHz: 0,
    cachedPitch: 0,
  }));

  synthVoices: SynthVoice[] = Array.from({ length: 3 }, () => ({
    pitch: 0,
    attack: 0,
    decay: 0,
    control: 0,
    volume: 0,
    noise: 0,
  }));

  outputEffectControl = 0;
  outputNoiseControl = 0;
  sequencePriorities: number[] = Array.from({ length: 32 }, () => 0);
  currentCommandStream: readonly SoundCommand[] = [];
  currentPattern: readonly PatternEvent[] = [];
  currentInstrument = 0;
  instrumentVolumes: number[] = [];
  modulationControl = 0;
  masterVolume = 0;
  noiseControl = 0;
  envelopeReset = 0;
  modulationParameterA = 0;
  modulationParameterB = 0;
  musicInitialized = 0;
  fadeCounter = 0;
  effectControl = 0;
  tickReload = 0;
  glideHigh = 0;
  glideLow = 0;
  patterns: readonly (readonly PatternEvent[])[] = [];
  outputModulation = 0;
  outputVolume = 0;
  savedPatterns: readonly (readonly PatternEvent[])[] = [];
  constructor(readonly game: GameComponents) {}
  /** Clear the three synthesized voices before a music/effect ownership change. */
  resetVoiceParameters(): void {
    for (const voice of this.synthVoices) {
      Object.assign(voice, { pitch: 0, attack: 0, decay: 0, control: 0, volume: 0, noise: 0 });
    }

    this.outputEffectControl = 0;
    this.outputNoiseControl = 0;
  }

  /** Reset one track while preserving the original instrument/pattern storage layout. */
  resetSoundTrack(track: number): void {
    requiredAt(this.tracks, track).status = 0;
    requiredAt(this.tracks, track).loopCounter = 0;
    requiredAt(this.tracks, track).commandCursor = 0;
    requiredAt(this.tracks, track).octaveOffset = 0;
    requiredAt(this.tracks, track).noteFlags = 0;
    requiredAt(this.tracks, track).gate = 0;
    requiredAt(this.tracks, track).envelopeCounter = 0;
    requiredAt(this.tracks, track).instrumentParameter5 = 0;
    requiredAt(this.tracks, track).volumeCounter = 0;
    requiredAt(this.tracks, track).instrumentParameter4 = 0;
    requiredAt(this.tracks, track).envelopeAttack = 0;
    requiredAt(this.tracks, track).envelopeDecay = 0;
    requiredAt(this.tracks, track).attackCounter = 0;
    requiredAt(this.tracks, track).decayCounter = 0;
    requiredAt(this.tracks, track).glideEnabled = 0;
    requiredAt(this.tracks, track).glideStep = 0;
    requiredAt(this.tracks, track).patternPending = 1;
    requiredAt(this.tracks, track).tickCountdown = this.tickReload & 255;
    requiredAt(this.tracks, track).envelopePhase = 128;
    this.envelopeReset = 128;
  }

  resetSoundTracksInSelectedRange(): void {
    for (let track = this.soundTrackHigh; track >= this.soundTrackLow; track--) {
      this.resetSoundTrack(track);
    }
  }

  loadSoundInstrumentDefinition(track: number, instrument: number): void {
    const definition = instrument;

    this.currentInstrument = definition & 65535;
    const targetTrack = requiredAt(this.tracks, track);
    const settings = requiredAt(this.game.definitions.instruments, instrument & 127);

    targetTrack.gate = settings.gate;
    targetTrack.envelopeAttack = settings.envelopeAttack;
    targetTrack.envelopeDecay = settings.envelopeDecay;
    targetTrack.envelopePhase = settings.envelopePhase;
    targetTrack.instrumentParameter4 = settings.instrumentParameter4;
    targetTrack.instrumentParameter5 = settings.instrumentParameter5;
    targetTrack.volume = settings.volume;
    targetTrack.noise = settings.noise;
    targetTrack.glideEnabled = settings.glideEnabled;
    targetTrack.glideStep = (targetTrack.glideStep & 65280) | settings.glideStep;
    targetTrack.octaveOffset = settings.octaveOffset;
    targetTrack.vibratoEnabled = settings.vibratoEnabled;
    targetTrack.vibratoGated = settings.vibratoGated;
    targetTrack.vibratoStep = settings.vibratoStep;
    targetTrack.vibratoPeriod = settings.vibratoPeriod;
    this.instrumentVolumes[instrument] = this.masterVolume & LOW_NIBBLE_MASK;
    this.modulationControl =
      this.modulationControl & requiredAt(MODULATION_CLEAR_MASKS, track) & 255;
    const modulation = settings.modulation;

    if (modulation & LOW_NIBBLE_MASK) {
      this.modulationControl =
        (((this.modulationControl | requiredAt(MODULATION_SET_MASKS, track)) & LOW_NIBBLE_MASK) |
          (modulation & HIGH_NIBBLE_MASK)) &
        255;
      this.masterVolume =
        (settings.masterVolume & HIGH_NIBBLE_MASK) | (this.masterVolume & LOW_NIBBLE_MASK);
      this.noiseControl = settings.noiseControl;
      this.envelopeReset = settings.envelopeReset;
      this.modulationParameterA = settings.modulationParameterA;
      this.modulationParameterB = settings.modulationParameterB;
    }

    const envelope = requiredAt(this.tracks, track).envelopePhase;

    if (envelope !== 0 && !(envelope & BYTE_HIGH_BIT)) {
      requiredAt(this.tracks, track).envelopePhase = track & 255;
    }

    requiredAt(this.tracks, track).attackCounter =
      requiredAt(this.tracks, track).envelopeAttack & 255;
    requiredAt(this.tracks, track).decayCounter =
      requiredAt(this.tracks, track).envelopeDecay & 255;
  }

  readPitch(field: PitchField, track: number): number {
    return requiredAt(this.tracks, track)[field];
  }

  writePitch(field: PitchField, track: number, pitch: number): void {
    requiredAt(this.tracks, track)[field] = pitch & WORD_MASK;
  }

  advanceSoundPitchGlide(track: number): void {
    const pitch = this.readPitch('pitch', track);
    const target = this.readPitch('targetPitch', track);

    if (pitch === target) {
      return;
    }

    const octave = requiredAt(this.tracks, track).octave;
    const rawStep = requiredAt(this.tracks, track).glideStep;
    const step = octave >= 16 ? 0 : (rawStep * 2 ** octave) & WORD_MASK;

    this.glideHigh = (step >>> 8) & 255;

    if (pitch > target) {
      this.glideLow = step & 255;
    }

    const changed = (pitch + (pitch < target ? step : -step)) & WORD_MASK;
    const result =
      pitch < target ? (changed >= target ? target : changed) : changed < target ? target : changed;

    this.writePitch('pitch', track, result);
  }

  /** 6BAC shared entry is a modulation step, with its initialization expressed by callers. */
  stepSoundPitchVibrato(track: number): void {
    let remaining = (requiredAt(this.tracks, track).vibratoTicks - 1) & BYTE_MASK;

    requiredAt(this.tracks, track).vibratoTicks = remaining & 255;

    if (remaining & BYTE_HIGH_BIT) {
      remaining = (requiredAt(this.tracks, track).vibratoPeriod - 1) & BYTE_MASK;
      requiredAt(this.tracks, track).vibratoTicks = remaining & 255;
      requiredAt(this.tracks, track).vibratoDirection =
        (requiredAt(this.tracks, track).vibratoDirection ^ BYTE_MASK) & 255;
    }

    let pitch = this.readPitch('vibratoPitch', track);

    pitch += requiredAt(this.tracks, track).vibratoDirection
      ? requiredAt(this.tracks, track).vibratoStep
      : -requiredAt(this.tracks, track).vibratoStep;
    this.writePitch('vibratoPitch', track, pitch);

    if (
      requiredAt(this.tracks, track).vibratoGated === 0 ||
      remaining === 0 ||
      remaining === requiredAt(this.tracks, track).vibratoPeriod >>> 1
    ) {
      this.writePitch('pitch', track, pitch);
    }
  }

  initializeVibratoHalfCycle(track: number): void {
    requiredAt(this.tracks, track).vibratoTicks =
      (requiredAt(this.tracks, track).vibratoPeriod >>> 1) & 255;
    requiredAt(this.tracks, track).vibratoDirection = 255;
    requiredAt(this.tracks, track).vibratoRestart = 0;
  }

  advanceSoundPitchVibrato(track: number): void {
    this.writePitch('vibratoPitch', track, this.readPitch('pitch', track));

    if (requiredAt(this.tracks, track).vibratoRestart !== 0) {
      this.initializeVibratoHalfCycle(track);
    }

    this.stepSoundPitchVibrato(track);
  }

  restartPitchVibratoWhenTargetChanges(track: number): void {
    if (
      (requiredAt(this.tracks, track).targetPitch & 255) !==
      requiredAt(this.tracks, track).lastTargetLow
    ) {
      const target = this.readPitch('targetPitch', track);

      this.writePitch('pitch', track, target);
      this.writePitch('vibratoPitch', track, target);
      requiredAt(this.tracks, track).lastTargetLow = target & 255;
      this.initializeVibratoHalfCycle(track);
    }

    this.stepSoundPitchVibrato(track);
  }

  updateTrackPitchModulation(track: number): void {
    const glide = requiredAt(this.tracks, track).glideEnabled !== 0;
    const vibrato = requiredAt(this.tracks, track).vibratoEnabled !== 0;

    if (glide) {
      this.advanceSoundPitchGlide(track);

      if (vibrato) {
        this.advanceSoundPitchVibrato(track);
      }
    } else if (vibrato) {
      this.restartPitchVibratoWhenTargetChanges(track);
    } else {
      this.writePitch('pitch', track, this.readPitch('targetPitch', track));
    }
  }

  initializeSoundSequenceTracks(sequence: number): void {
    const definition = requiredAt(SOUND_SEQUENCES, sequence - 1);
    const first = this.soundTrackLow;

    this.initializedSoundSequence = sequence;
    this.activeSoundTrackCounter = 2;
    this.resetVoiceParameters();
    this.resetSoundTracksInSelectedRange();

    for (let track = first; track < first + 3; track++) {
      const current = requiredAt(this.tracks, track);

      current.status = 129;
      current.tickCountdown = this.tickReload;
      current.commandStream = requiredAt(definition.tracks, track - first);
    }

    this.outputVolume = this.masterVolume;
    this.patterns = definition.patterns;
  }

  /** Play one original note-pattern record; FF advances the enclosing command stream. */
  advanceSoundTrackNotePattern(track: number, patternIndex: number): { continueCommands: boolean } {
    const current = requiredAt(this.tracks, track);

    if (current.patternPending !== 0) {
      current.pattern = requiredAt(this.patterns, patternIndex);
      this.currentPattern = current.pattern;
      current.patternCursor = 0;
      current.patternPending = 0;
    } else {
      current.noteTicks = (current.noteTicks - 1) & BYTE_MASK;

      if (current.noteTicks !== 0) {
        return { continueCommands: false };
      }

      if (current.releaseTicks === 0) {
        current.releaseTicks = 1;
        current.noteTicks = 1;

        if (!(current.noteFlags & 64)) {
          current.gate &= 254;
        }

        return { continueCommands: false };
      }

      current.patternCursor++;
    }

    const pattern = this.currentPattern;

    for (;;) {
      const event = pattern[current.patternCursor];

      if (!event) {
        current.patternPending = 1;
        current.commandCursor++;

        return { continueCommands: true };
      }

      if (event.kind === 'instrument') {
        this.loadSoundInstrumentDefinition(track, event.instrument);
        current.patternCursor++;
        continue;
      }

      current.note = event.note;

      if (event.note !== 0) {
        const octave = (event.octave + current.octaveOffset) & BYTE_MASK;

        current.octave = octave;
        const basePitch = requiredAt(NOTE_PITCHES, event.note) | 256;

        this.writePitch(
          'targetPitch',
          track,
          octave >= 16 ? 0 : (basePitch * 2 ** octave) & WORD_MASK,
        );
      }

      current.releaseTicks = 0;
      const duration = requiredAt(NOTE_DURATIONS, event.duration);

      current.noteTicks = duration;

      if (event.duration === 14) {
        current.releaseTicks = duration;
      }

      if (current.noteFlags === 0) {
        this.writePitch('pitch', track, this.readPitch('targetPitch', track));
        requiredAt(this.tracks, 0).vibratoRestart = 255;
      }

      current.noteFlags = event.articulation;

      if (event.note !== 0) {
        current.gate |= 1;
      }

      return { continueCommands: false };
    }
  }

  advanceSoundTrackCommands(track: number): void {
    const stream = requiredAt(this.tracks, track).commandStream;

    this.currentCommandStream = stream;
    this.currentPattern = requiredAt(this.tracks, track).pattern;

    for (;;) {
      const cursor = requiredAt(this.tracks, track).commandCursor;
      const command = requiredAt(stream, cursor);

      switch (command.kind) {
        case 'stop':
          this.resetSoundTrack(track);
          this.activeSoundTrackCounter = (this.activeSoundTrackCounter - 1) & 255;

          if (this.activeSoundTrackCounter & BYTE_HIGH_BIT) {
            this.soundSequence = SoundSequence.Music;
          }

          return;
        case 'playPattern':
          if (this.advanceSoundTrackNotePattern(track, command.pattern).continueCommands) {
            continue;
          }

          this.updateTrackPitchModulation(track);

          return;
        case 'jump':
          requiredAt(this.tracks, track).commandCursor = command.cursor;
          break;
        case 'repeat': {
          const count = requiredAt(this.tracks, track).loopCounter;

          if (count === 0) {
            requiredAt(this.tracks, track).commandCursor = command.cursor;
            requiredAt(this.tracks, track).loopCounter = command.count;
          } else {
            const remaining = (count - 1) & BYTE_MASK;

            requiredAt(this.tracks, track).loopCounter = remaining & 255;
            requiredAt(this.tracks, track).commandCursor =
              (remaining === 0 ? cursor + 1 : command.cursor) & 255;
          }

          break;
        }

        default:
          throw new Error(`Unknown original sound command ${String(command)}`);
      }
    }
  }

  /** 64C1: effects temporarily own three tracks; music resumes its saved pattern bank. */
  advanceSoundSequencer(): void {
    const sequence = this.soundSequence;

    if (sequence === 1) {
      if (this.initializedSoundSequence !== SoundSequence.Music) {
        if ((this.masterVolume & LOW_NIBBLE_MASK) !== 0) {
          this.masterVolume = (this.masterVolume - 1) & 255;
          this.outputVolume = this.masterVolume & 255;

          return;
        }

        this.initializedSoundSequence = SoundSequence.Music;
        this.soundTrackHigh = 2;
        this.soundTrackLow = 0;

        if (this.musicInitialized === 0) {
          this.musicInitialized = 255;
          this.initializeSoundSequenceTracks(sequence);

          return;
        }

        this.resetVoiceParameters();
        this.patterns = this.savedPatterns;
      }

      if ((this.masterVolume & LOW_NIBBLE_MASK) !== 15) {
        this.fadeCounter = (this.fadeCounter + 32) & 255;

        if (this.fadeCounter === 0) {
          this.masterVolume = (this.masterVolume + 1) & 255;
        }
      }
    } else {
      this.soundTrackHigh = 5;
      this.soundTrackLow = 3;

      if (sequence === 0) {
        return;
      }

      if (this.initializedSoundSequence === SoundSequence.Music) {
        this.savedPatterns = this.patterns;
      }

      this.masterVolume = (this.masterVolume | 15) & 255;
      this.outputVolume = this.masterVolume & 255;

      if (sequence !== this.initializedSoundSequence) {
        this.initializeSoundSequenceTracks(sequence);

        return;
      }
    }

    this.outputVolume = this.masterVolume & 255;
    this.outputModulation = this.modulationControl & 255;
    this.outputEffectControl = this.effectControl & 255;
    this.outputNoiseControl = this.noiseControl & 255;

    for (let track = this.soundTrackHigh; track >= this.soundTrackLow; track--) {
      if (requiredAt(this.tracks, track).status === 0) {
        continue;
      }

      const remaining = (requiredAt(this.tracks, track).tickCountdown - 1) & BYTE_MASK;

      requiredAt(this.tracks, track).tickCountdown = remaining & 255;

      if (remaining === 0) {
        requiredAt(this.tracks, track).tickCountdown = this.tickReload & 255;
        this.advanceSoundTrackCommands(track);
      } else {
        this.updateTrackPitchModulation(track);
      }
    }

    let voice = 2;

    for (let track = this.soundTrackHigh; track >= this.soundTrackLow; track--, voice--) {
      const current = requiredAt(this.tracks, track);

      if (!(current.status & BYTE_HIGH_BIT)) {
        continue;
      }

      this.synthVoices[voice] = {
        pitch: current.pitch,
        attack: current.attackCounter,
        decay: current.decayCounter,
        control: current.gate,
        volume: current.volume,
        noise: current.noise,
      };
    }
  }
}
