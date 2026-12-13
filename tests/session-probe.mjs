// The only place that knows how a score and the stage clock are stored. Scenarios and
// expectations speak in packed decimal scores (0x123456 is 123,456 points) and whole seconds.
export function scoreOf(player) {
  return player.score;
}

export function setScore(player, score) {
  player.score = score;
}

export function secondsOf(session) {
  return session.stageSecondsRemaining;
}

export function setSeconds(session, seconds) {
  session.stageSecondsRemaining = seconds;
}

export function entryScoreOf(entry) {
  return entry.score;
}
