/*
 * The scene picture, composed whole each frame: the panel's rows from its values on the scene's
 * background, the street from its panorama (or the stage's plain background), the text of the
 * screen, then every entity's sprite over them in draw order. Only the
 * player's origin correction, which `renderer.ts` keeps, comes from earlier frames.
 */
import { Ink } from '../palette.js';
import { Screen, unitsToPicture } from '../screen.js';
import { PLAYER_SLOT } from '../../entities/entity-slots.js';
import { ActorSize, isSize } from '../../entities/street-room.js';
import { Facing } from '../../entities/motion-rules.js';
import type { Pose } from '../../actors/sheets.js';
import { type Entity, hasActed, heldWidth } from '../../entities/pool.js';
import { PROP_ANCHOR_ABOVE_OWNER } from '../../world/playfield.js';
import { requiredAt } from '../../required.js';
import { SPRITE_ORIGIN, worldCoordinate, wrapPage } from '../../world/projection.js';
import type { EntityKind } from '../../entities/kinds.js';
import type { IndexedBitmap } from '../../../resources.js';
import { drawSprite, writeText } from '../drawing.js';
import { fillPixels, keepBackdrop, lineOffset, type VideoBuffers } from '../video-buffers.js';
import { paintHud } from './hud-paint.js';
import { paintStreetLine } from './panorama.js';
import type { SceneRenderer } from './renderer.js';
import { EVEN_ROW_MASK, SPRITE_DRAW_ORDER } from './view.js';

/** A sprite row drawn once (a prop without doubled lines) or on two picture lines. */
const SINGLE_LINE = 1;
const DOUBLED_LINE = 2;
/** Rule: sprites stand on a grid of eight world units across (the original placed them by half-byte columns). */
const SPRITE_GRID_UNITS = 8;
/** The player's pose on the floor row moves its origin by this much; in the air there is no correction. */
const PLAYER_POSE_ORIGIN_CORRECTION = 8;

/** Where a sprite stands across the world: its x on the grid, counted across both pages. */
function gridX(worldX: number): number {
  return Math.floor(worldX / SPRITE_GRID_UNITS) * SPRITE_GRID_UNITS;
}

/** Rule: sprite rows are even (the original cleared the lowest bit of a row). */
function evenRow(row: number): number {
  return row & EVEN_ROW_MASK;
}

/** What a slot draws now: its pose, and where its picture's left edge (world units) and top (rows) lie. */
interface PlacedSprite {
  pose: Pose;
  left: number;
  top: number;
}

/**
 * The player's origin correction is taken whenever its drawn pose changes, and kept in between
 * (found by comparing recorded frames: it is not derived from the current pose). It is taken when
 * the picture is composed, because only then has this update's geometry said whether the player
 * stands on the floor row; at the moment the pose is shown that is still last update's answer
 * (taking it there changes 75 recorded presents). An empty slot forgets the drawn pose, so the
 * next frame takes it again.
 */
function playerOriginCorrection(renderer: SceneRenderer, player: Entity, empty: boolean): number {
  const origin = renderer.playerOrigin;

  if (origin.pose !== player.shownPose) {
    origin.pose = player.shownPose;
    origin.correction = player.onFloorRow ? PLAYER_POSE_ORIGIN_CORRECTION : 0;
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
function propPlace(renderer: SceneRenderer): { x: number; y: number } | undefined {
  const { propHolder } = renderer.edgeMask;

  if (propHolder === undefined) {
    return undefined;
  }

  const holder = requiredAt(renderer.parts.entities.items, propHolder);

  if (!hasActed(holder)) {
    return undefined;
  }

  const anchor = evenRow(wrapPage(holder.seen.height - PROP_ANCHOR_ABOVE_OWNER));
  const x = gridX(holder.x);

  return x === 0 || anchor === 0 ? undefined : { x, y: wrapPage(anchor + PROP_ANCHOR_ABOVE_OWNER) };
}

/**
 * The box of the slot's sprite, from its entity alone, or undefined when nothing is drawn. An empty
 * slot also resets its entity's drawn frame. The street prop's column and row come from its holder
 * (`propPlace`), and it is empty while nobody holds it.
 */
function placeSprite(renderer: SceneRenderer, slot: number): PlacedSprite | undefined {
  const actor = requiredAt(renderer.parts.entities.items, slot);
  let role: EntityKind | undefined = actor.role;
  let x: number;
  let y: number;

  if (isSize(actor.standing, ActorSize.Prop)) {
    const place = propPlace(renderer);

    x = place?.x ?? 0;
    y = place?.y ?? 0;
    role = place === undefined ? undefined : actor.role;
  } else {
    x = gridX(actor.x);
    y = evenRow(actor.y);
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

  let right: number;

  if (actor.facing === Facing.Right) {
    right = worldCoordinate(worldCoordinate(x + drawn.bearing) + drawn.width);
  } else {
    // A mirrored picture is laid out inside the picture's size: its right edge is that width from
    // the origin, less the bearing. The original keeps this as a per-variant table of "frame bottoms"
    // whose ten values equal the variants' widths (tests/artwork-layout.test.mjs).
    right = worldCoordinate(x + heldWidth(actor) - drawn.bearing);
  }

  const bottom = wrapPage(y - drawn.bottomInset - correction);

  return { pose, left: right - drawn.width, top: wrapPage(bottom - drawn.height) };
}

/** Draw the picture of one slot's pose where it was placed. */
function drawPose(
  renderer: SceneRenderer,
  sprites: ReadonlyMap<string, IndexedBitmap>,
  picture: IndexedBitmap,
  slot: number,
  { pose, left, top }: PlacedSprite,
): void {
  // A pose that draws nothing holds the actor's place only.
  if (pose.image === undefined) {
    return;
  }

  const sprite = sprites.get(pose.image);

  if (sprite === undefined) {
    throw new RangeError(`No picture for sprite ${pose.image}`);
  }

  const entity = requiredAt(renderer.parts.entities.items, slot);

  drawSprite(picture, sprite, {
    left: unitsToPicture(left - SPRITE_ORIGIN.units),
    top: top - SPRITE_ORIGIN.rows,
    mirrored: entity.facing !== Facing.Right,
    linesPerRow:
      isSize(entity.standing, ActorSize.Prop) && !entity.doubledLines ? SINGLE_LINE : DOUBLED_LINE,
  });
}

/** Draw every entity's sprite over the picture, back to front. */
function drawSprites(
  renderer: SceneRenderer,
  sprites: ReadonlyMap<string, IndexedBitmap>,
  picture: IndexedBitmap,
): void {
  for (const slot of SPRITE_DRAW_ORDER) {
    const placed = placeSprite(renderer, slot);

    if (placed) {
      drawPose(renderer, sprites, picture, slot, placed);
    }
  }
}

/** The screen's text over the background, in the stage's background colour. */
function paintShownText(renderer: SceneRenderer, picture: IndexedBitmap): void {
  for (const { column, row, text, colour } of renderer.shownText) {
    writeText(
      picture,
      renderer.glyphs,
      text,
      { column, row },
      {
        foreground: colour,
        background: renderer.backgroundColor,
      },
    );
  }
}

/** Fill the picture's lines from `top` up to `bottom` with one colour. */
function fillLines(buffers: VideoBuffers, top: number, bottom: number, colour: number): void {
  fillPixels(buffers.video, lineOffset(top), (bottom - top) * Screen.width, colour);
}

/** The street's rows: its panorama over the backdrop, or the stage's plain background without a street. */
function paintStreet(renderer: SceneRenderer, buffers: VideoBuffers): void {
  const { street } = renderer;

  if (street === undefined) {
    fillLines(buffers, Screen.panelHeight, Screen.height, renderer.backgroundColor);

    return;
  }

  for (let line = Screen.panelHeight; line < Screen.height; line++) {
    paintStreetLine(
      street,
      renderer.parts.camera.viewportLeftUnits,
      buffers,
      line,
      0,
      Screen.width,
    );
  }
}

/** Compose the whole picture into the video layer. */
export function composePicture(
  renderer: SceneRenderer,
  sprites: ReadonlyMap<string, IndexedBitmap>,
  buffers: VideoBuffers,
): void {
  const picture = { width: Screen.width, height: Screen.height, pixels: buffers.video };

  fillLines(buffers, 0, Screen.panelHeight, Ink.blue);
  paintHud(renderer, sprites, buffers);
  paintStreet(renderer, buffers);

  paintShownText(renderer, picture);

  // Before the street enters, the tiles' picture is what the street later scrolls over.
  if (renderer.street === undefined) {
    keepBackdrop(buffers);
  }

  drawSprites(renderer, sprites, picture);
}
