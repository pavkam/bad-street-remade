import { Screen } from '../screen.js';
import { numberTiles } from '../../ui/font.js';
import { hudInk, hudLayout, playerPanel, STAGE_NUMBER_CELLS } from '../../ui/hud-layout.js';
import { NO_ARTWORK_VARIANT, NO_OWNER } from '../../entities/artwork-rules.js';
import { screenText } from '../../ui/screen-text.js';
import { requiredAt, toByte } from '../../encoding.js';
import { TileGrid } from '../video-format.js';
import { ENTITY_CAPACITY, EntityRole } from '../../entities/entity-slots.js';

import type { StreetCamera } from '../../world/street-camera.js';
import type { StageDirector } from '../../world/stage.js';
import type { EntityPool } from '../../entities/pool.js';
import type { GameHud } from '../../session/hud.js';
import type { PlayerSession } from '../../session/players.js';
import type { SceneRenderer } from './renderer.js';
import { drawScreenText, type InvalidateTiles } from '../tiles.js';
import { EDGE_MASK_GLYPH } from './view.js';

/** The colour slot the HUD rows, an empty scene and the stage, score and table screens use as background. */
export const SCENE_BACKGROUND_COLOR = 6;
/** The playfield in byte columns and rows. */
/**
 * The last 24 cells of the plane are not tiles: the glyph-255 edge mask reads its eight bytes
 * from them, so clearing the street stops short.
 */
const STREET_TILES_END_CELL = 1000;
/** The fourth tile row (cells 120 to 159) is the HUD's last row, drawn with the edge-mask glyph. */
const EDGE_MASK_ROW_FIRST_CELL = 120;
/** Overlay colour of the cells below the HUD's last row, and of the edge-mask row itself. */
const STREET_TILE_COLOR = 7;
const EDGE_MASK_ROW_COLOR = 6;
/** The first overlay cell of the street proper (the HUD panel ends before it). */
const STREET_OVERLAY_FIRST_CELL = 184;

/** What the scene setup reads of the game: the scene renderer's planes, the street's stage and camera, the entities and the session's HUD facts. */
export interface SceneSetupContext {
  readonly camera: Pick<StreetCamera, 'stepPixels' | 'resetViewport' | 'requestedPixelsPerUpdate'>;
  readonly entities: Pick<EntityPool, 'items' | 'jumpMomentum'>;
  readonly hud: Pick<GameHud, 'labelledStageNumber' | 'turnPlayer' | 'leaderName'>;
  readonly renderer: SceneRenderer;
  readonly session: Pick<
    PlayerSession,
    'active' | 'mode' | 'activePlayerOrdinal' | 'menuStreet' | 'menuPlayers'
  >;
  readonly stage: Pick<StageDirector, 'encounter'>;
}

/** Builds the scene's starting picture: clears owners and tiles, lays out the HUD template and the stage backdrop, and writes the stage number panels and start message. */
export class SceneSetup {
  constructor(private readonly game: SceneSetupContext) {}
  /** The renderer's state before the first scene: the polling parameters and the prop's line count. */
  resetSceneRendererState(): void {
    this.game.renderer.drawPropWithDoubledLines();
  }

  resetStageAttackProgress(): void {
    this.game.entities.jumpMomentum = 0;
  }

  clearActorAndArtworkOwners(): void {
    for (const record of this.game.renderer.ownerCells) {
      record.savedOwner = NO_OWNER;
      record.owner = NO_OWNER;
    }

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = requiredAt(this.game.entities.items, entity);

      actor.role = EntityRole.Unused;
      actor.assetVariant = NO_ARTWORK_VARIANT;
    }

    this.resetStageAttackProgress();
  }

  invalidateFirstSceneTileRow(): void {
    for (let cell = 0; cell < TileGrid.Columns; cell++) {
      this.game.renderer.overlayTiles[EDGE_MASK_ROW_FIRST_CELL + cell] = EDGE_MASK_ROW_COLOR;
      this.game.renderer.primaryTiles[EDGE_MASK_ROW_FIRST_CELL + cell] = EDGE_MASK_GLYPH;
    }
  }

  resetSceneTileOverlayAttributes(): void {
    this.game.renderer.overlayTiles.fill(STREET_TILE_COLOR, STREET_OVERLAY_FIRST_CELL);
  }

  clearSceneTileViewport(invalidate: InvalidateTiles): void {
    this.game.renderer.primaryTiles.fill(0, Screen.streetFirstTile, STREET_TILES_END_CELL);
    invalidate({ ...Screen.bounds });
  }

  resetViewportAndSceneTiles(invalidate: InvalidateTiles): void {
    this.game.camera.stepPixels = 0;
    this.game.renderer.backgroundColor = SCENE_BACKGROUND_COLOR;
    this.resetSceneTileOverlayAttributes();
    this.clearSceneTileViewport(invalidate);
  }

  loadSceneResourceAndResetViewport(color: number, invalidate: InvalidateTiles): void {
    this.game.renderer.street = undefined;
    this.clearActorAndArtworkOwners();
    this.resetViewportAndSceneTiles(invalidate);
    this.game.camera.resetViewport();
    this.game.stage.encounter.scrollGate = 'scrolling';
    this.game.renderer.paletteForegroundA = 0;
    this.game.renderer.paletteForegroundB = 0;
    this.game.renderer.backgroundColor = toByte(color);
    this.invalidateFirstSceneTileRow();
  }

  buildHudTileTemplate(invalidate: InvalidateTiles): void {
    const { primaryTiles, overlayTiles } = this.game.renderer;

    primaryTiles.fill(0, 0, hudLayout.panelCells);
    overlayTiles.fill(hudInk.blank, 0, hudLayout.panelCells);

    for (const label of hudLayout.labels) {
      primaryTiles.set(label.glyphs, label.at);
      overlayTiles.fill(hudInk.text, label.at, label.at + label.glyphs.length);
    }

    invalidate(hudLayout.panel);
  }

  initializeSceneResourceAndHudTemplate(invalidate: InvalidateTiles): void {
    this.loadSceneResourceAndResetViewport(SCENE_BACKGROUND_COLOR, invalidate);
    this.buildHudTileTemplate(invalidate);
  }

  prepareStageBackdrop(invalidate: InvalidateTiles): void {
    this.loadSceneResourceAndResetViewport(SCENE_BACKGROUND_COLOR, invalidate);
    this.game.camera.requestedPixelsPerUpdate = 0;
  }

  updateStageNumberPanels(): void {
    const panel = playerPanel(this.game.session.activePlayerOrdinal);
    const destination = panel?.stageOnes ?? hudLayout.unassignedIndicator;
    const other = (panel === hudLayout.playerOne ? hudLayout.playerTwo : hudLayout.playerOne)
      .stageOnes;

    const [tens, ones] = numberTiles(this.game.session.active.stageNumber, STAGE_NUMBER_CELLS);

    this.game.renderer.primaryTiles[destination] = ones ?? 0;
    this.game.renderer.primaryTiles[destination - 1] = tens ?? 0;
    this.game.renderer.primaryTiles[other - 1] = 0;
    this.game.renderer.primaryTiles[other] = 0;
  }

  prepareStageStartMessage(invalidate: InvalidateTiles): boolean {
    if (this.game.session.mode.kind === 'attract') {
      return false;
    }

    this.updateStageNumberPanels();
    this.game.hud.labelledStageNumber = this.game.session.active.stageNumber;
    drawScreenText(this.game, screenText.stageStart, invalidate);

    return true;
  }
}
