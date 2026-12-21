import { HERTZ_PER_UNIT, tuned } from '../../../dist/audio/pitch.js';
import { writtenSound } from './score.mjs';
import { NO_OUTPUT, track } from '../../../dist/audio/index.js';
import { synthesizer } from '../../../dist/audio/synthesizer.js';
import { SoundPriority } from '../../../dist/units/sound-priority.js';
import { grannyProjectile, streetTheme } from '../../../dist/sounds/index.js';
import { heldStrikeFinale, knockdown, recovery } from '../../audio-cues/retired-cues/index.mjs';

/**
 * The sound the recordings were made with. The game departs from it in several ways
 * (docs/evidence/compatibility.md, tests/sound-departures.test.mjs); `withRecordedSound` takes them back
 * for one game, so that everything else of its sound is compared with the original.
 */

/** The theme's pause was used up when it came back, and grew again by a step for every this many it played. */
const PAUSE_REGROWS_EVERY = 8;

export function withRecordedSound(game) {
  const { audio } = game;

  withSingleSpeaker(game);
  carryVoices(audio);
  muteBlows(audio);
  regrowPause(audio);
  keepEndedFanfare(game);

  return game;
}

/** Project the live parts onto the two slots wired to the original PC speaker.
 * This also lets us check the pre-polyphony recordings independently of the
 * four older playback differences. Each new mixer gives the high voice first turn.
 */
export function withSingleSpeaker(game) {
  const { audio } = game;
  let previousMixer;

  // The speaker captures use the written tempo, one batch every 1/18 second.
  audio.enqueue(streetTheme);

  // The speaker played every written step without Web Audio envelopes. It
  // counted the theme's pause again after an effect, even halfway through a tick.
  const step = audio.step;

  audio.step = () => {
    if (audio.playing && audio.playing !== streetTheme) {
      audio.pause = streetTheme.pauseSteps;
    }

    step();
  };

  audio.tick = () => {
    if (!audio.soundEnabled) {
      return;
    }

    if (audio.playing === streetTheme && !audio.musicEnabled) {
      audio.silence();

      return;
    }

    audio.step();
    audio.step();
    audio.refresh();
  };

  audio.refresh = () => {
    if (previousMixer !== audio.mixer) {
      previousMixer = audio.mixer;
      audio.lastVoice = 0;
    }

    // The speaker ignored pitches below 768 units and could still offer
    // the final pitch of a part after its instructions had run out.
    const speakers = audio.audible.map(({ heard }) => ({
      playing: true,
      heard: heard.pitch < 768 ? { pitch: 0, struck: false } : heard,
    }));
    const [low, , high] = audio.mixer.next(speakers);

    if (!low && !high) {
      audio.silence();

      return;
    }

    audio.lastVoice = high && (!low || audio.lastVoice === 0) ? 2 : 0;
    audio.output.playTones([(audio.lastVoice === 2 ? high : low) * HERTZ_PER_UNIT]);
  };

  return game;
}

function emptyChannels() {
  const empty = () => [];

  return track([empty, empty, empty]).channels();
}

/** The voices that began before they were given a vibrato, or the lack of one: they kept the one left to them. */
const KEPT_VIBRATO = new Map([
  [knockdown, [0]],
  [recovery, [0]],
  [grannyProjectile, [0]],
]);

/**
 * A voice of the effects kept its pitch and its vibrato from one effect to the next, and the output what it was
 * last asked for. A game began with the voices as a knockdown leaves them.
 */
function carryVoices(audio, left = voicesAfter(knockdown)) {
  const { mixer } = audio;
  let { channels } = left;
  const vibratos = [...left.vibratos];

  Object.defineProperty(audio, 'mixer', { get: () => mixer, set() {} });
  Object.defineProperty(audio, 'effects', {
    get: () => channels,
    set(parts) {
      // Only the three original slots inherited instrument state. New layers
      // belong to the live mix, and a missing original slot stays silent.
      const next = emptyChannels().map((empty, index) => parts[index] ?? empty);

      for (const [index, channel] of next.entries()) {
        const {
          pitch,
          octave,
          vibrato,
          sounds,
          scoredNote: note = channels[index].note,
        } = channels[index];
        let first;
        const keeps = KEPT_VIBRATO.get(audio.playing)?.includes(index);
        const kept = vibratos[index];
        const modulate = channel.modulate.bind(channel);

        Object.assign(channel, { pitch, note, octave, vibrato, sounds });
        channel.modulate = (beat) => {
          // The projectile selects its own instrument after its opening G4.
          first ??= beat;
          const isUnset = audio.playing === grannyProjectile ? beat === first : !beat.vibrato;
          const played = keeps && isUnset ? { ...beat, vibrato: kept } : beat;

          // An interrupted slide left its written target for the following effect.
          const written = writtenSound(beat);

          channel.sounds = written;
          channel.scoredNote =
            typeof written === 'string' ? channel.note : tuned(written.pitch, written.octave, 0);
          // The rest of the held strike was a note struck, too low to be heard.
          channel.struck ||= beat.sounds === 'rest';
          // Where a swing begins is the game's own; the original always began halfway up.
          vibratos[index] = played.vibrato && { ...played.vibrato, begins: undefined };
          // The second slide of the throw switches to instrument 14 (phrase 22).
          // Its starting pitch still includes the wave from the first slide.
          const slide =
            beat.slide ?? (audio.playing === heldStrikeFinale && index === 2 ? 17 : undefined);

          if (beat.glide && slide !== undefined) {
            // With a phase inherited from another effect the wave can touch the old
            // target early. Apply the original instrument's limit in that case.
            const destination = channel.note;

            channel.note = channel.scoredNote;
            channel.octave = written.octave ?? channel.octave;
            modulate({ ...played, slide, glide: undefined });
            channel.note = destination;
          } else {
            modulate(played);
          }
        };
      }

      channels = next;
    },
  });

  return { vibratos, current: () => channels };
}

/** What a sound that has been played to its end leaves of its voices, when nothing was left to it. */
function voicesAfter(sound) {
  const { audio } = withSingleSpeaker({ audio: synthesizer(NO_OUTPUT) });
  const { vibratos, current } = carryVoices(audio, { channels: emptyChannels(), vibratos: [] });

  audio.play(sound, 0, 'what it leaves');

  while (audio.playing === sound) {
    audio.tick();
  }

  return { channels: current(), vibratos };
}

/** The punch, the strike forward and the knockback had the priority of the theme, so they never cut in. */
function muteBlows(audio) {
  const play = audio.play.bind(audio);

  audio.play = (effect, priority, reason) => {
    if (priority > SoundPriority.blow) {
      play(effect, priority, reason);
    }
  };
}

/** An effect called off before its first step left the theme to start again, after what its pause had regrown to. */
function regrowPause(audio) {
  const playMusic = audio.playMusic.bind(audio);
  const stepMusic = audio.stepMusic.bind(audio);
  let played = 0;

  audio.playMusic = () => {
    const { restartPending } = audio;

    playMusic();
    audio.restartPending = restartPending;
  };

  audio.stepMusic = (track, starts) => {
    const waits = starts && audio.pause > 0;

    stepMusic(track, starts);

    if (!waits && audio.pause < track.pauseSteps && ++played === PAUSE_REGROWS_EVERY) {
      played = 0;
      audio.pause++;
    }
  };
}

/**
 * An extra life won when the fanfare was the last effect started did not start it again. No tape wins
 * one then, so only the session the game has now is changed, which is the one the recorder of the cues uses.
 */
function keepEndedFanfare({ audio, session }) {
  const award = session.award.bind(session);

  session.award = (points) => {
    const { restartPending } = audio;
    const bonusLife = award(points);

    if (bonusLife) {
      audio.restartPending = restartPending;
    }

    return bonusLife;
  };
}
