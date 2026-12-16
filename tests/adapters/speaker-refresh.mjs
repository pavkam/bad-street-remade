// One refresh of the speaker, and what it asked for: the voice that played and its frequency,
// both null when the speaker was silenced.
export function refreshed(audio, speaker) {
  let frequencyHz = null;

  audio.refreshSpeaker({
    ...speaker,
    playTone: (hz) => {
      frequencyHz = hz;
      speaker.playTone(hz);
    },
  });

  return { voice: frequencyHz === null ? null : audio.speakerVoiceCursor, frequencyHz };
}
