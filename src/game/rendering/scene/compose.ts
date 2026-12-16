/*
 * The scene picture, composed whole each frame: the panel's rows from its record on the scene's
 * background, the street from its panorama (or the stage's plain background), the text of the
 * screen, then every entity's sprite over them in draw order. Nothing is kept from the previous frame's picture except what the rules named
 * in `renderer.ts` and below say the original showed.
 *
 * Verification: every picture the game presents on every recorded tape matches
 * the incremental compositor this replaced (repaint boxes, saved background cache, owner cells),
 * except the frames listed in tests/composition-exceptions.mjs.
 */
import { Screen } from '../screen.js';
import { ActorSize, isSize } from '../../entities/street-room.js';
import { Facing } from '../../entities/motion-rules.js';
import type { Pose } from '../../actors/sheets.js';
import { type Entity, heldWidth } from '../../entities/pool.js';
import { PROP_ANCHOR_ABOVE_OWNER } from '../../world/playfield.js';
import { requiredAt, toByte } from '../../encoding.js';
import { toColumns } from '../../world/projection.js';
import type { EntityKind } from '../../entities/kinds.js';
import { drawSpans } from '../raster/sprite-spans.js';
import type { IndexedBitmap } from '../../../resources.js';
import { Picture } from '../video-format.js';
import { writeText } from '../text-writer.js';
import { fillPixels } from '../pixels.js';
import { keepBackdrop, lineOffset, type VideoBuffers } from '../video-buffers.js';
import { hudLayout } from '../../ui/hud-layout.js';
import { paintHud } from './hud-paint.js';
import { paintStreetLine } from './panorama.js';
import type { SceneRenderer } from './renderer.js';
import { SCENE_BACKGROUND_COLOR } from './setup.js';
import { EVEN_ROW_MASK, SPRITE_DRAW_ORDER, SPRITE_MARGIN_ROWS } from './view.js';

/** A sprite row drawn once (a prop without doubled lines) or on two picture lines. */
const SINGLE_LINE = 1;
const DOUBLED_LINE = 2;
/** An entity x of eight scene units is four byte columns of the playfield. */
const SCENE_UNITS_PER_COLUMN = 8;
const COLUMN_UNITS = 4;
const PLAYER_SLOT = 0;
/** The player's pose on the floor line moves its origin by this much; in the air there is no correction. */
const PLAYER_POSE_ORIGIN_CORRECTION = 8;

/** The byte column of a world x: four-unit columns, counted across both pages. */
function column(worldX: number): number {
  return Math.floor(worldX / SCENE_UNITS_PER_COLUMN) * COLUMN_UNITS;
}

/** A camera step moves the street by four byte columns. */
const SCROLL_COLUMNS = 4;

/** What a slot would draw now: the facts that decide whether it changed, and its box. */
interface PlacedSprite {
  role: EntityKind;
  column: number;
  row: number;
  facing: Facing;
  pose: Pose;
  /** The right edge, top and bottom of its box in byte columns and rows. */
  right: number;
  top: number;
  bottom: number;
}

/**
 * The player's origin correction is taken whenever its drawn pose changes, and kept in between
 * (found by comparing recorded frames: it is not derived from the current pose). An empty slot
 * forgets the drawn pose, so the next frame takes it again.
 */
function playerOriginCorrection(renderer: SceneRenderer, player: Entity, empty: boolean): number {
  const origin = renderer.playerOrigin;

  if (origin.pose !== player.shownPose) {
    origin.pose = player.shownPose;
    origin.correction = player.onFloorLine ? PLAYER_POSE_ORIGIN_CORRECTION : 0;
  }

  if (empty) {
    origin.pose = undefined;
  }

  return origin.correction;
}

/**
 * Where the street prop is drawn: from whoever holds its place in the street, once that actor is
 * free to act. The anchor lies one band above its row and on an even row, as the original aligned
 * its first repaint region; the prop is not drawn when its column or its anchor is zero.
 */
function propPlace(renderer: SceneRenderer): { column: number; row: number } | undefined {
  const { propHolder } = renderer.edgeMask;

  if (propHolder === undefined) {
    return undefined;
  }

  const holder = requiredAt(renderer.parts.entities.items, propHolder);

  if (holder.actionLockTicks !== 0) {
    return undefined;
  }

  const anchor = toByte(holder.seen.height - PROP_ANCHOR_ABOVE_OWNER) & EVEN_ROW_MASK;
  const prop = column(holder.x);

  return prop === 0 || anchor === 0
    ? undefined
    : { column: prop, row: toByte(anchor + PROP_ANCHOR_ABOVE_OWNER) };
}

/**
 * The box of the slot's sprite, from its entity alone, or undefined when nothing is drawn. An empty
 * slot also resets its entity's drawn frame. The street prop's column and row come from its holder
 * (`propPlace`), and it is empty while nobody holds it.
 */
function placeSprite(renderer: SceneRenderer, slot: number): PlacedSprite | undefined {
  const actor = requiredAt(renderer.parts.entities.items, slot);
  let role: EntityKind | undefined = actor.role;
  let origin: number;
  let row: number;

  if (isSize(actor.standing, ActorSize.Prop)) {
    const place = propPlace(renderer);

    origin = place?.column ?? 0;
    row = place?.row ?? 0;
    role = place === undefined ? undefined : actor.role;
  } else {
    origin = column(actor.x);
    row = actor.y & EVEN_ROW_MASK;
  }

  const correction =
    slot === PLAYER_SLOT ? playerOriginCorrection(renderer, actor, role === undefined) : 0;

  if (role === undefined) {
    actor.shownPose = undefined;
  }

  const pose = actor.shownPose;

  if (role === undefined || pose === undefined) {
    return undefined;
  }

  const { drawn } = pose;

  // The renderer draws a picture at the shipped resolution only; a sheet that states a larger
  // artScale needs the drawing side of it (the rules already play it identically).
  if (pose.image !== undefined && pose.artScale !== 1) {
    throw new RangeError(
      `The renderer cannot draw ${pose.image} at artScale ${String(pose.artScale)} yet; only artScale 1 is drawn`,
    );
  }

  // The rules hold the picture's measures in world units; the picture is placed in scene columns.
  const bearing = toColumns(drawn.bearing);
  let right: number;

  if (actor.facing === Facing.Right) {
    right = toByte(toByte(origin + bearing) + toColumns(drawn.width));
  } else {
    // A mirrored picture is laid out inside the picture's size: its right edge is that width from
    // the origin, less the bearing. The original keeps this as a per-variant table of "frame bottoms"
    // whose ten values equal the variants' widths (tests/artwork-layout.test.mjs).
    right = toByte(origin + toColumns(heldWidth(actor)) - bearing);
  }

  const bottom = toByte(row - drawn.bottomInset - correction);

  return {
    role,
    column: origin,
    row,
    facing: actor.facing,
    pose,
    right,
    top: toByte(bottom - drawn.height),
    bottom,
  };
}

/** Draw one sprite into the picture. */
function drawSprite(
  renderer: SceneRenderer,
  sprites: ReadonlyMap<string, IndexedBitmap>,
  buffers: VideoBuffers,
  slot: number,
  box: PlacedSprite,
  place: { lag: number; top: number; bottom: number },
): void {
  const entity = requiredAt(renderer.parts.entities.items, slot);
  const { pose } = box;

  // A pose that draws nothing holds the actor's place only.
  if (pose.image === undefined) {
    return;
  }

  const bitmap = sprites.get(pose.image);

  if (bitmap === undefined) {
    throw new RangeError(`No picture for sprite ${pose.image}`);
  }

  const rowCount =
    isSize(entity.standing, ActorSize.Prop) && !renderer.propDoubledLines
      ? SINGLE_LINE
      : DOUBLED_LINE;

  renderer.parts.spriteRenderer.paintSprite(
    bitmap,
    {
      x: box.right - toColumns(pose.drawn.width) + place.lag,
      y: box.top,
      mirrored: entity.facing !== Facing.Right,
      rowCount,
    },
    (spans, layout) => {
      drawSpans(buffers.video, spans, layout);
    },
    { left: 0, right: Screen.columns, top: place.top, bottom: place.bottom },
  );
}

/**
 * The lines a changed sprite is repainted down to: the original repainted a box around the old and
 * the new extent, so lines below the lower of the two bottoms were left alone. With a bottom that
 * wrapped past the end of the byte row that box is short of the sprite (rule sprite-repaint-bottom,
 * clear-5 frames 1269, 1310 and 1334 of the recorded pins).
 */
function repaintBottom(previousBottom: number, bottom: number): number {
  const line = Math.max(previousBottom, bottom) - SPRITE_MARGIN_ROWS;

  return line < 0 || line >= Screen.height ? Screen.height : line;
}

/** Draw every entity's sprite over the picture, back to front, with the two rules that need what the slot drew last frame. */
function drawSprites(
  renderer: SceneRenderer,
  sprites: ReadonlyMap<string, IndexedBitmap>,
  buffers: VideoBuffers,
): void {
  const scrolled = renderer.streetScrolled;

  renderer.streetScrolled = false;

  for (const slot of SPRITE_DRAW_ORDER) {
    const memory = requiredAt(renderer.spriteMemory, slot);
    const placed = placeSprite(renderer, slot);

    if (!placed) {
      Object.assign(memory, { role: undefined, bottom: 0, hudLag: 0 });
      continue;
    }

    // The sprite is unchanged when it is where the street's scroll carried it from last frame.
    const unchanged =
      memory.role === placed.role &&
      memory.pose === placed.pose &&
      memory.facing === placed.facing &&
      memory.row === placed.row &&
      memory.column === toByte(placed.column + (scrolled ? SCROLL_COLUMNS : 0));
    // Rule hud-rows-do-not-scroll: the HUD rows do not scroll, so the part of an unchanged sprite
    // over them stays where it was while the street (and the rest of the sprite) moves on.
    const lag = unchanged ? memory.hudLag + (scrolled ? SCROLL_COLUMNS : 0) : 0;
    const bottom = unchanged ? Screen.height : repaintBottom(memory.bottom, placed.bottom);

    drawSprite(renderer, sprites, buffers, slot, placed, {
      lag: 0,
      top: lag > 0 ? Screen.hud.bottom : 0,
      bottom,
    });

    if (lag > 0) {
      drawSprite(renderer, sprites, buffers, slot, placed, {
        lag,
        top: 0,
        bottom: Screen.hud.bottom,
      });
    }

    Object.assign(memory, {
      role: placed.role,
      column: placed.column,
      row: placed.row,
      facing: placed.facing,
      pose: placed.pose,
      bottom: placed.bottom,
      hudLag: lag,
    });
  }
}

/** The screen's text over the background, in the stage's background colour. */
function paintShownText(renderer: SceneRenderer, buffers: VideoBuffers): void {
  const picture = { width: Picture.Width, height: Picture.Height, pixels: buffers.video };

  for (const { place, tiles, colour } of renderer.backdrop.texts) {
    writeText(picture, renderer.glyphs, tiles, place, {
      foreground: colour,
      background: renderer.backgroundColor,
    });
  }
}

/** Fill the picture's lines from `top` up to `bottom` with one colour. */
function fillLines(buffers: VideoBuffers, top: number, bottom: number, colour: number): void {
  fillPixels(buffers.video, lineOffset(top), (bottom - top) * Picture.Width, colour);
}

/** The street's rows: its panorama over the backdrop, or the stage's plain background without a street. */
function paintStreet(renderer: SceneRenderer, buffers: VideoBuffers): void {
  const { street } = renderer;

  if (street === undefined) {
    fillLines(buffers, Screen.street.top, Picture.Height, renderer.backgroundColor);

    return;
  }

  for (let line = Screen.street.top; line < Picture.Height; line++) {
    paintStreetLine(
      street,
      renderer.parts.camera.viewportLeftUnits,
      buffers,
      line,
      0,
      Picture.Width,
    );
  }
}

/** Compose the whole picture into the video layer. */
export function composePicture(
  renderer: SceneRenderer,
  sprites: ReadonlyMap<string, IndexedBitmap>,
  buffers: VideoBuffers,
): void {
  renderer.refreshShownInk();

  fillLines(buffers, hudLayout.panel.bottom, Screen.hud.bottom, SCENE_BACKGROUND_COLOR);
  paintHud(renderer, buffers);
  paintStreet(renderer, buffers);

  paintShownText(renderer, buffers);

  // Before the street enters, the tiles' picture is what the street later scrolls over.
  if (renderer.street === undefined) {
    keepBackdrop(buffers);
  }

  drawSprites(renderer, sprites, buffers);
}
