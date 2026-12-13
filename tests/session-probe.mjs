// The only place that knows how a score and the stage clock are stored. Scenarios and
// expectations speak in packed decimal scores (0x123456 is 123,456 points) and whole seconds.
export function scoreOf(player) {
  const [low, middle, high] = player.score;

  return (high << 16) | (middle << 8) | low;
}

export function setScore(player, score) {
  player.score = [score & 255, (score >> 8) & 255, (score >> 16) & 255];
}

export function secondsOf(session) {
  const [hundreds, tens, ones] = session.timeDigits;

  return hundreds * 100 + tens * 10 + ones;
}

export function setSeconds(session, seconds) {
  session.timeDigits = [Math.floor(seconds / 100), Math.floor(seconds / 10) % 10, seconds % 10];
}

export function entryScoreOf(entry) {
  const [high, middle, low] = entry.score;

  return (high << 16) | (middle << 8) | low;
}
