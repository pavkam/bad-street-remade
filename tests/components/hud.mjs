/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/session/hud.js';
export const drawActivePlayerScore = (game, ...args) => game.hud.drawActivePlayerScore(...args);
export const drawPlayerTurnLabel = (game, ...args) => game.hud.drawPlayerTurnLabel(...args);
export const updateStageTimerTiles = (game, ...args) => game.hud.updateStageTimerTiles(...args);
export const markTimerTileCellsDirty = (game, ...args) => game.hud.markTimerTileCellsDirty(...args);
export const blinkLowTimeWarning = (game, ...args) => game.hud.blinkLowTimeWarning(...args);
export const drawActivePlayerLives = (game, ...args) => game.hud.drawActivePlayerLives(...args);
export const drawPlayerStamina = (game, ...args) => game.hud.drawPlayerStamina(...args);
export const clearOpponentStaminaPanel = (game, ...args) =>
  game.hud.clearOpponentStaminaPanel(...args);
export const updateOpponentStaminaPanel = (game, ...args) =>
  game.hud.updateOpponentStaminaPanel(...args);
export const drawHighScoreLeader = (game, ...args) => game.hud.drawHighScoreLeader(...args);
export const initializePlayerSessionState = (game, ...args) =>
  game.hud.initializePlayerSessionState(...args);
