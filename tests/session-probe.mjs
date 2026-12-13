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

// A stage number counts the stages passed; the panel shows it as two decimal digits.
export function setStageNumber(player, number) {
  player.stageNumber = number;
}

export function stageNumberOf(player) {
  return player.stageNumber;
}

// Recorded entry states hold the displayed ASCII digits, as the original kept them.
export function assignPlayerState(player, { stageTens, stageOnes, ...rest }) {
  Object.assign(player, rest);

  if (stageTens !== undefined || stageOnes !== undefined) {
    player.stageNumber = (stageTens - 48) * 10 + (stageOnes - 48);
  }
}

// The opponent panel tracks one actor slot, or none (reported as 255 here).
export function setOpponentPanel(hud, { slot, previous, cleared, countdown }) {
  hud.opponentSlot = slot === 255 ? undefined : slot;
  hud.previousOpponentSlot = previous === 255 ? undefined : previous;
  hud.opponentPanel = cleared ? 'blank' : 'framed';
  hud.opponentCountdown = countdown;
}

export function opponentPanelOf(hud) {
  return [
    hud.opponentSlot ?? 255,
    hud.previousOpponentSlot ?? 255,
    hud.opponentPanel === 'blank',
    hud.opponentCountdown,
  ];
}

export function menuStageOf(session) {
  return session.menuStageCharacter;
}

// The ASCII digits the stage panel shows for a player's stage number.
export function displayedDigitsOf(player) {
  return [48 + (Math.floor(player.stageNumber / 10) % 10), 48 + (player.stageNumber % 10)];
}
