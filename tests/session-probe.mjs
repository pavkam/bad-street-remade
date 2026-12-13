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
  player.stageTens = 48 + (Math.floor(number / 10) % 10);
  player.stageOnes = 48 + (number % 10);
}

export function stageNumberOf(player) {
  return (player.stageTens - 48) * 10 + (player.stageOnes - 48);
}

// The opponent panel tracks one actor slot, or none (reported as 255 here).
export function setOpponentPanel(hud, { slot, previous, cleared, countdown }) {
  hud.opponentSlot = slot;
  hud.previousOpponentSlot = previous;
  hud.opponentPanelStatus = cleared ? 255 : 0;
  hud.opponentCountdown = countdown;
}

export function opponentPanelOf(hud) {
  return [
    hud.opponentSlot,
    hud.previousOpponentSlot,
    hud.opponentPanelStatus === 255,
    hud.opponentCountdown,
  ];
}

export function menuStageOf(session) {
  return session.menuStageCharacter;
}
