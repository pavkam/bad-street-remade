/** Frozen pre-cleanup stage consumers. Offline equivalence evidence only. */
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../../dist/game/encoding.js';
import { SoundSequence } from '../../dist/game/game-rules.js';
import { DIFFICULTY_TIME_PENALTIES } from './data-stages.js';

export class StageConfigurationReference {
  async runSessionLoop(): Promise<void> {
    const state = this.components;

    state.renderer.adapterParameterA = state.renderer.adapterParameterA & 253 & 255;
    state.renderer.adapterParameterB = state.renderer.adapterParameterB & 253 & 255;
    state.renderer.renderParameter = 0;
    state.renderer.rendererFlags = 0;
    state.renderer.rendererDirtyRegions = 0;
    state.scenes.prepareStageBackdrop(this.invalidateTiles);
    state.resetSessionWorkspace();
    state.renderer.sceneCallbackFlag = (state.renderer.sceneCallbackFlag + 1) & 255;
    state.session.furthestVariant = 3;
    state.session.playerCount = 1;
    state.bands.resetSceneRendererState();
    this.bands.resetSceneContinuation();
    state.scenes.initializeSceneResourceAndHudTemplate(this.invalidateTiles);
    state.session.initializeEntityHeightLanes();
    state.renderer.rendererPhaseAndFlags = 16;
    state.renderer.rendererFlags = 27;
    state.hud.initializePlayerSessionState(this.invalidateTiles);

    for (;;) {
      state.renderer.rendererResponseCount = 255;
      state.renderer.sceneCallbackFlag = (state.renderer.sceneCallbackFlag + 1) & 255;
      state.hud.markTimerTileCellsDirty();
      state.audio.soundSequence = SoundSequence.Music;
      await this.runTitleMenuOrEnterDemo();
      state.hud.initializePlayerSessionState(this.invalidateTiles);
      let outcome: LifecycleOutcome = 'restart-stage';

      while (outcome === 'restart-stage') {
        this.boundary('stage.setup');
        state.hud.drawPlayerTurnLabel(this.invalidateTiles);
        state.scenes.prepareStageBackdrop(this.invalidateTiles);

        if (!(state.session.active.completionCountdown & BYTE_HIGH_BIT)) {
          if (state.session.active.progress !== 0 && (await this.awardRemainingTimeBonus())) {
            break;
          }

          state.session.advanceStageState();
        }

        if (
          state.scenes.prepareStageStartMessage(this.invalidateTiles) &&
          (await this.waitWithSceneUpdates(90))
        ) {
          break;
        }

        if (state.session.mode.kind !== 'attract') {
          state.session.initializeStageTimerDigits(
            () => state.hud.markTimerTileCellsDirty(),
            () => state.hud.updateStageTimerTiles(this.invalidateTiles),
          );
        }

        state.entityAssets.resetEntityPool();
        state.scenes.resetStageAttackProgress();
        state.session.initializeStageSpawnStream();
        state.renderer.foregroundColorA =
          requiredAt(this.components.definitions.stages, state.session.active.variant)
            .foregroundColorA & 255;
        state.renderer.foregroundColorB =
          requiredAt(this.components.definitions.stages, state.session.active.variant)
            .foregroundColorB & 255;

        if (
          await this.initializeAndPrefillStageScene(
            requiredAt(this.components.definitions.stages, state.session.active.variant)
              .backgroundColor,
            requiredAt(this.components.definitions.stages, state.session.active.variant).backdrop,
          )
        ) {
          break;
        }

        if (state.audio.soundSequence === 23) {
          state.audio.soundSequence = SoundSequence.Music;
        }

        state.session.active.completionCountdown = 250;
        this.boundary('stage.enter');
        outcome = await this.runStageFrames();
      }
    }
  }

  advanceStageState(): {
    variant: number;
    displayedDigits: readonly [number, number];
  } {
    let ones = (this.active.stageOnes + 1) & BYTE_MASK;

    this.active.progress = ones & 255;

    if (ones >= 58) {
      ones = 48;
      let tens = (this.active.stageTens + 1) & BYTE_MASK;

      if (tens >= 58) {
        tens = 48;
      }

      this.active.stageTens = tens & 255;
    }

    this.active.stageOnes = ones & 255;
    const variant = requiredAt(this.game.definitions.stages, this.active.variant).nextVariant;

    this.active.variant = variant & 255;

    if (variant < 8 && variant >= this.furthestVariant) {
      this.furthestVariant = variant & 255;
    }

    return { variant, displayedDigits: [this.active.stageTens, ones] };
  }

  initializeStageTimerDigits(markDirty: () => void, drawDigits: () => void): void {
    const variant = this.active.variant;

    this.timeDigits[0] = requiredAt(this.game.definitions.stages, variant).timeTens & 255;
    this.timeDigits[1] = requiredAt(this.game.definitions.stages, variant).timeOnes & 255;
    this.timeDigits[2] = 0;
    const penalty = requiredAt(DIFFICULTY_TIME_PENALTIES, this.active.difficulty & 3);
    const oldMiddle = requiredAt(this.timeDigits, 1);
    let middle = (oldMiddle - penalty) & BYTE_MASK;

    if (oldMiddle < penalty) {
      middle = (middle + 10) & BYTE_MASK;
      const tens = (requiredAt(this.timeDigits, 0) - 1) & BYTE_MASK;

      if (tens & BYTE_HIGH_BIT) {
        middle = 3;
      } else {
        this.timeDigits[0] = tens & 255;
      }
    }

    this.timeDigits[1] = middle & 255;
    markDirty();
    drawDigits();
  }
}
