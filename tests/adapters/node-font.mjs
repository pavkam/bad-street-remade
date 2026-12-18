import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { canvasFont } from '../../dist/rendering/canvas-font.js';
import fontUrl from '../../dist/page/compiled-font.js';

const bytes = Buffer.from(fontUrl.split(',')[1], 'base64');

if (!GlobalFonts.register(bytes, 'Press Start 2P')) {
  throw new Error('Cannot load Press Start 2P');
}

export const font = canvasFont(createCanvas(1, 1).getContext('2d'));
