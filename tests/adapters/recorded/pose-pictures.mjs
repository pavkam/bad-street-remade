// A pose's own picture name as the pose tables pinned it before poses that look alike shared one
// file: the sheet's folder and the kebab-case pose name. The pins keep that identity per pose.
import { recordedPoseName } from './pose-order.mjs';

/** Kebab-case file name of a PascalCase pose name. */
function kebab(name) {
  return `${name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`;
}

/** The pinned image name of a pose (named as the recordings name it). */
export function formerImage(sheet, name) {
  return `${sheet.folder}/${kebab(recordedPoseName(sheet.folder, name))}`;
}

/** The file name the pinned tables gave a picture, from the name the game gives it. */
export function recordedFileName(image) {
  return `${image}.bmp`;
}
