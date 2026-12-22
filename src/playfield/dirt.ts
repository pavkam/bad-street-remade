import { artUnits } from '../geometry.js';
import type { Image, Surface } from '../rendering/index.js';
import type { Unit } from '../units/unit.js';
import type { DrawnHead, StreetUnits } from './index.js';

/** The reaction of one with dirt in the eyes, as the fighters name it. */
export const DUSTED = 'impact:Dust';

/** The cloud of grit round a blinded head: its pictures, in order, and how long each is shown. */
const CLOUD = [
  'player/dirt-in-face-first',
  'player/dirt-in-face-second',
  'player/dirt-in-face-third',
  'player/dirt-in-face-fourth',
] as const;
const CLOUD_PICTURE_MS = 111;

/** The grit as it leaves the boot, shown in order for as long as the foot is out. */
const SPRAY = [
  'player/dirt-spray-first',
  'player/dirt-spray-second',
  'player/dirt-spray-third',
] as const;
const SPRAY_PICTURE_MS = 56;

/** The picture of the player with his foot scuffing the street. */
const SCUFF = 'player/dust-kick-scuff';

/** The shipped sprites have two pixels for each one of the street's. */
const ART_SCALE = 2;

/** How far the cloud sits above the top of the picture it covers, in rows, so that it hides the eyes. */
const CLOUD_LIFT_ROWS = 4;

/**
 * Kicked dirt, as the eye sees it: the spray off the player's boot, and a cloud of grit round the head
 * of whoever stands rubbing it out of his eyes. It is drawn over the street and changes no rule: the
 * cloud is there exactly as long as the victim's reaction is.
 */
export function dirt(options: {
  units: Pick<StreetUnits, 'present' | 'player' | 'unitOf'>;
  pictures: ReadonlyMap<string, Image>;
}): {
  draw(
    surface: Surface,
    head: (unit: Unit) => DrawnHead | undefined,
    view: { left: number; top: number },
    timeMs: number,
  ): void;
} {
  const { units, pictures } = options;
  /** When the foot went out, by the animation clock. */
  let scuffedAtMs: number | undefined;

  function show(
    surface: Surface,
    name: string,
    left: number,
    top: number,
    mirrored: boolean,
  ): void {
    const picture = pictures.get(name);

    if (picture !== undefined) {
      surface.draw(Math.round(left), Math.round(top), picture, {
        width: artUnits(picture.width, ART_SCALE),
        height: artUnits(picture.height, ART_SCALE),
        mirrored,
      });
    }
  }

  function isDusted(unit: Unit): boolean {
    const identity = unit.control.lastSelection?.identity;

    return identity !== undefined && 'name' in identity && identity.name === DUSTED;
  }

  function widthOf(name: string): number {
    return artUnits(pictures.get(name)?.width ?? 0, ART_SCALE);
  }

  function heightOf(name: string): number {
    return artUnits(pictures.get(name)?.height ?? 0, ART_SCALE);
  }

  return {
    draw(surface, head, _view, timeMs) {
      for (const unit of units.present()) {
        const at = isDusted(unit) ? head(unit) : undefined;

        if (at !== undefined) {
          const name = CLOUD[Math.floor(timeMs / CLOUD_PICTURE_MS) % CLOUD.length] ?? CLOUD[0];

          show(
            surface,
            name,
            at.left + (at.width - widthOf(name)) / 2,
            at.top - CLOUD_LIFT_ROWS,
            at.mirrored,
          );
        }
      }

      const kicker = units.unitOf(units.player);
      const foot = kicker?.state.shownPose?.image === SCUFF ? head(kicker) : undefined;

      if (foot === undefined) {
        scuffedAtMs = undefined;

        return;
      }

      scuffedAtMs ??= timeMs;

      const name = SPRAY[Math.floor((timeMs - scuffedAtMs) / SPRAY_PICTURE_MS)];

      if (name !== undefined) {
        // The spray starts at the toe of the boot and flies the way he faces.
        show(
          surface,
          name,
          foot.mirrored ? foot.left - widthOf(name) : foot.left + foot.width,
          foot.top + foot.height - heightOf(name),
          foot.mirrored,
        );
      }
    },
  };
}
