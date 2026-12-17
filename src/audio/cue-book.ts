import { requiredNamed } from '../game/required.js';
import { type ScoreInstruments, type SoundCue, soundCue } from './score.js';
import score from './compiled-score.js';
import { CUE_PRIORITIES, type SoundCueId } from './sound-cues.js';

/** A cue a family brings: its score, and the shipped cue it ranks with ("like the knockdown"). */
export interface FamilyCue {
  readonly score: SoundCue;
  readonly like: SoundCueId;
}

/** The sounds of a family: its cues by name, and the instruments its scores use besides the shipped ones. */
export interface FamilySounds {
  readonly cues: Readonly<Record<string, FamilyCue>>;
  readonly instruments?: ScoreInstruments;
}

/** What a family's sound folder compiles to: its cues by name and its own instruments. */
export interface BuiltSounds {
  readonly cues: Readonly<Record<string, SoundCue>>;
  readonly instruments: ScoreInstruments;
}

/**
 * Every cue a game can play: the shipped ones and the ones its families bring. A family's cue has
 * the place of the shipped cue it is "like", so it is equal to it: it does not interrupt it and
 * is not interrupted by it unless a stronger cue comes.
 */
export class CueBook {
  /** The instruments of every score: the shipped ones and the families'. */
  readonly instruments: ScoreInstruments;

  constructor(
    private readonly brought: Readonly<Record<string, FamilyCue>> = {},
    instruments: ScoreInstruments = {},
  ) {
    this.instruments = { ...score.instruments, ...instruments };
  }

  /** The score of a cue. */
  score(cue: SoundCueId): SoundCue {
    return this.brought[cue]?.score ?? soundCue(cue);
  }

  /** The place of a cue in the order of cues (see `CUES_WEAKEST_FIRST`): what a request is compared by. */
  place(cue: SoundCueId): number {
    return requiredNamed(CUE_PRIORITIES, this.brought[cue]?.like ?? cue);
  }
}
