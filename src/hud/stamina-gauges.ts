import { cut, gaugeOccupantOf, note, occupantOf } from '../spike.js';
// The stamina gauges under the clock: the player's, and the opponent's with the word ENEMY, which
// follows the last fighter struck or, failing one, looks for one every few updates.
import { SCREEN_COLOURS } from '../artwork/colours.js';
import { isSize, UnitSize } from '../units/unit-size.js';
import type { Slot } from '../units/state.js';
import type { Slots } from '../streets/playfield/slots.js';
import { GAUGES, LINES, PIECE_WIDTH } from './layout.js';
import type { PanelPainter } from './panel-painter.js';

const STAMINA_SEGMENTS = 10;
/** The opponent gauge waits this many frames before it looks for another opponent. */
const OPPONENT_SEARCH_DELAY_FRAMES = 9;

/** The two stamina gauges, as the panel shows them. */
export class StaminaGauges {
  /** Whether the word PLAYER is on the panel: from the panel's first build. */
  labelled = false;
  /** The stamina the player's gauge shows (segments filled); undefined while no gauge is shown. */
  player: number | undefined = undefined;
  /** The stamina the opponent's gauge shows, and with it its label; undefined while neither is shown. */
  opponentGauge: number | undefined = undefined;
  /**
   * Updates to pass before the gauge looks for an opponent again; zero looks, and only a find reloads it.
   * It keeps its count while a unit is followed, so a search after losing one still waits it out.
   */
  opponentCountdown = 0;
  /** The unit the opponent gauge follows; undefined while nobody is tracked. */
  opponent: Slot | undefined;

  constructor(private readonly slots: Pick<Slots, 'at' | 'player' | 'enemies'>) {
    // A new game tracks the first slot, whether or not a unit lives there.
    this.opponent = slots.at(0);
  }

  /** The panel is rebuilt: the word is on it and neither gauge is shown; the opponent stays tracked. */
  reset(): void {
    this.labelled = true;
    this.player = undefined;
    this.opponentGauge = undefined;
  }

  /** A new game: the player's gauge full, nobody followed. */
  startGame(): void {
    this.player = STAMINA_SEGMENTS;
    this.clearOpponent();
  }

  /** The player's gauge shows the stamina, up to a full gauge; a gauge that is not shown stays so. */
  showPlayer(): void {
    if (this.player !== undefined) {
      this.player = Math.min(this.slots.player.health, STAMINA_SEGMENTS);
    }
  }

  clearOpponent(): void {
    this.opponentGauge = undefined;
    this.opponent = undefined;
  }

  /** The tracked opponent, or undefined when nobody is tracked or the unit is gone. */
  private liveOpponent(): Slot | undefined {
    if (this.opponent?.role !== undefined && occupantOf.get(this.opponent) !== gaugeOccupantOf.get(this)) {
      note('opponent gauge: follows a new unit in the same place');

      if (cut('gauge')) {
        return undefined;
      }
    }

    return this.opponent?.role === undefined ? undefined : this.opponent;
  }

  /** Every few updates, pick the highest-numbered live fighter (not a prop or band) as the opponent. */
  private searchForOpponent(): void {
    const countdown = this.opponentCountdown;

    if (countdown !== 0) {
      this.opponentCountdown = countdown - 1;

      return;
    }

    for (const slot of this.slots.enemies()) {
      if (isSize(slot.standing, UnitSize.Prop, UnitSize.Wide, UnitSize.Bubble)) {
        continue;
      }

      this.opponent = slot;
      gaugeOccupantOf.set(this, occupantOf.get(slot));
      this.opponentCountdown = OPPONENT_SEARCH_DELAY_FRAMES;
      break;
    }
  }

  updateOpponent(): void {
    if (this.opponent === undefined) {
      this.searchForOpponent();
    }

    const opponent = this.liveOpponent();

    if (opponent === undefined) {
      this.clearOpponent();

      return;
    }

    // The gauge appears, with its label, when a unit is followed.
    this.opponentGauge = Math.min(opponent.health, STAMINA_SEGMENTS);
  }

  /** The words, then the gauges. */
  paint(painter: PanelPainter): void {
    this.drawLabels(painter);
    this.drawGauges(painter);
  }

  private drawLabels(painter: PanelPainter): void {
    const place = { x: GAUGES.labelsEnd, align: 'right', colour: SCREEN_COLOURS.text } as const;

    if (this.labelled) {
      painter.text('PLAYER', { ...place, top: LINES.score });
    }

    if (this.opponentGauge !== undefined) {
      painter.text('ENEMY', { ...place, top: LINES.lives });
    }
  }

  private drawGauges(painter: PanelPainter): void {
    gauge(painter, LINES.score, this.player);
    gauge(painter, LINES.lives, this.opponentGauge);
  }
}

/** A gauge: its segments, as many filled as there is stamina, and its end. */
function gauge(painter: PanelPainter, top: number, stamina: number | undefined): void {
  if (stamina === undefined) {
    return;
  }

  for (let segment = 0; segment < STAMINA_SEGMENTS; segment++) {
    painter.piece(
      segment < stamina ? 'stamina-filled' : 'stamina-depleted',
      GAUGES.left + segment * PIECE_WIDTH,
      top,
    );
  }

  painter.piece('stamina-end', GAUGES.left + STAMINA_SEGMENTS * PIECE_WIDTH, top);
}
