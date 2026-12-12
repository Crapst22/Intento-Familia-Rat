// Imports Luca's pyjama assets from /refs (movement sheet + dialogue
// portrait) into game-ready PNGs, same pipeline as import-refs.mjs.
// Run with: node scripts/import-pyjama.mjs
import path from 'node:path';
import {
  ROOT, PROCESSED, decode, asPix, keyBackground, bounds, cropPix, resample,
  preview, sheetFrames, packSheet,
} from './lib/ref-image.mjs';

const GAME = path.join(ROOT, 'public', 'assets', 'demo');

// --- pyjama movement sheet (4x4, 16x24 frames like 'hero') ------------------
{
  const src = keyBackground(decode('sprite heroe de todas las direcciones del personaje incluyendo accion de movimiento para cada direccion pero dormido.jpeg'));
  asPix(src).save(path.join(PROCESSED, 'raw-hero-pyjama-keyed.png'));
  const frames = sheetFrames(src);
  const { sheet } = packSheet(src, frames, 16, 24);
  sheet.save(path.join(PROCESSED, 'hero-pyjama-sheet-16x24.png'));
  sheet.save(path.join(GAME, 'hero-pyjama.png'));
  preview(sheet, 8).save(path.join(PROCESSED, 'preview-hero-pyjama-8x.png'));
  console.log('[hero-pyjama] cells=4x4 empty=' + frames.filter((f) => !f.bb).length);
}

// --- pyjama dialogue portrait ------------------------------------------------
{
  const src = keyBackground(decode('sprite luca dormido para dialogo.jpeg'));
  const bb = bounds(src);
  const crop = cropPix(src, bb);
  crop.save(path.join(PROCESSED, 'portrait-pyjama-full.png'));
  const side = Math.min(crop.w, Math.round(crop.h * 0.42));
  const ox = Math.max(0, Math.round((crop.w - side) / 2));
  const bust = cropPix(crop, { x: ox, y: 0, w: side, h: side });
  resample(bust, { x: 0, y: 0, w: bust.w, h: bust.h }, 64, 64).save(path.join(GAME, 'portrait-pyjama.png'));
  console.log(`[portrait-pyjama] trimmed=${bb.w}x${bb.h}`);
}
