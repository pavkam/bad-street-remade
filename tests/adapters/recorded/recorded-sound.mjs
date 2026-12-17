import { Strength } from '../../../dist/sounds/game-sound.js';
import { knockdown } from '../../../dist/sounds/knockdown.js';

/**
 * The sound the recordings were made with. The game departs from it in four approved ways
 * (docs/evidence/compatibility.md, tests/sound-departures.test.mjs); `withRecordedSound` takes them back
 * for one game, so that everything else of its sound is compared with the original.
 */

/** The theme's pause was used up when it came back, and grew again by a step for every this many it played. */
const PAUSE_REGROWS_EVERY = 8;

export function withRecordedSound(game) {
  const { audio } = game;

  primeEffects(audio);
  muteBlows(audio);
  regrowPause(audio);
  keepEndedFanfare(game);

  return game;
}

/** The voices of the effects began as a knockdown leaves them: its last pitch, and the phase of its vibrato. */
function primeEffects({ effects }) {
  for (const [index, channel] of effects.entries()) {
    channel.start(knockdown.voices[index]);

    while (channel.playing) {
      channel.step();
    }

    channel.quiet();
  }
}

/** The punch, the strike forward and the knockback were as weak as the theme, so they never cut in. */
function muteBlows(audio) {
  const playEffect = audio.playEffect.bind(audio);

  audio.playEffect = (effect) => {
    if (effect.strength > Strength.Blow) {
      playEffect(effect);
    }
  };
}

/** An effect called off before its first step left the theme to start again, after what its pause had regrown to. */
function regrowPause(audio) {
  const stepTrack = audio.stepTrack.bind(audio);
  let played = 0;

  audio.playTrack = () => {
    audio.selected = audio.track;
  };

  audio.stepTrack = (track, starts) => {
    const waits = starts && audio.pause > 0;

    stepTrack(track, starts);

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
