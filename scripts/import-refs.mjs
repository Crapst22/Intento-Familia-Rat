// Imports the hand-drawn reference JPGs from /refs and writes cleaned,
// game-ready PNGs into /refs/processed for inspection.
// Run with: npm run import:refs
import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT, REFS, PROCESSED, decode, asPix, keyBackground, bounds, cropPix, resample,
  preview, sheetFrames, packSheet,
} from './lib/ref-image.mjs';

const OUT = PROCESSED;
const GAME = path.join(ROOT, 'public', 'assets', 'city');
const GAME_PROP_HEIGHTS = [64, 48, 32, 28, 56, 40, 72, 32];
const SHEETS = {
  hero: {
    file: 'sprite heroe de todas las direcciones del personaje incluyendo accion de movimiento para cada direccion.jpg',
    frame: [16, 24],
  },
  bandit: { file: 'Sprite de un bandido movimiento.jpg', frame: [16, 24] },
  boss: { file: 'sprite boss bandido con movimiento.jpg', frame: [32, 48] },
};

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(GAME, { recursive: true });

// --- character sheets ------------------------------------------------------
for (const [key, cfg] of Object.entries(SHEETS)) {
  const src = keyBackground(decode(cfg.file));
  asPix(src).save(path.join(OUT, `raw-${key}-keyed.png`));

  const frames = sheetFrames(src);
  const { sheet } = packSheet(src, frames, cfg.frame[0], cfg.frame[1]);
  sheet.save(path.join(OUT, `${key}-sheet-${cfg.frame[0]}x${cfg.frame[1]}.png`));
  sheet.save(path.join(GAME, `${key}.png`));
  preview(sheet, 8).save(path.join(OUT, `preview-${key}-8x.png`));

  console.log(
    `[${key}] cells=4x4 frame=${cfg.frame[0]}x${cfg.frame[1]}` +
      ` empty=${frames.filter((f) => !f.bb).length}` +
      ` content=${frames.map((f) => (f.bb ? `${f.bb.w}x${f.bb.h}` : '-')).join(' ')}`,
  );
}

// --- portrait --------------------------------------------------------------
{
  const src = keyBackground(decode('sprite heroe cuando aparezca en un dialogo.jpg'));
  const bb = bounds(src);
  const crop = cropPix(src, bb);
  crop.save(path.join(OUT, 'portrait-full.png'));
  crop.save(path.join(GAME, 'portrait.png'));

  // Square bust crop (head + shoulders) for the dialogue panel.
  const side = Math.min(crop.w, Math.round(crop.h * 0.42));
  const ox = Math.max(0, Math.round((crop.w - side) / 2));
  const bust = cropPix(crop, { x: ox, y: 0, w: side, h: side });
  bust.save(path.join(OUT, 'portrait-bust-raw.png'));
  resample(bust, { x: 0, y: 0, w: bust.w, h: bust.h }, 64, 64).save(path.join(OUT, 'portrait-bust-64.png'));
  resample(bust, { x: 0, y: 0, w: bust.w, h: bust.h }, 64, 64).save(path.join(GAME, 'portrait-bust.png'));
  resample(crop, { x: 0, y: 0, w: crop.w, h: crop.h }, 64, Math.round((64 * crop.h) / crop.w)).save(
    path.join(OUT, 'portrait-full-64.png'),
  );
  console.log(`[portrait] trimmed=${bb.w}x${bb.h} bust=${bust.w}x${bust.h}`);
}

// --- grounds ---------------------------------------------------------------
{
  const src = decode('sprite de los suelos.jpg');
  // The sheet is three vertical swatches; the first seam is unmistakable at
  // x=533, the other one sits at the following third.
  const cuts = [0, 533, 1066, src.w];
  for (let i = 0; i < 3; i++) {
    const w = cuts[i + 1] - cuts[i];
    const crop = { x: cuts[i], y: 0, w, h: src.h };
    resample(src, crop, 64, 64, false).save(path.join(OUT, `ground-${i + 1}-64.png`));
    resample(src, crop, 16, 16, false).save(path.join(OUT, `ground-${i + 1}-16.png`));
    resample(src, crop, 64, 64, false).save(path.join(GAME, `ground-${i + 1}.png`));
    resample(src, crop, 16, 16, false).save(path.join(GAME, `ground-${i + 1}-16.png`));
    console.log(`[ground ${i + 1}] ${w}x${src.h} -> 64x64`);
  }
}

// --- props -----------------------------------------------------------------
{
  const img = keyBackground(decode('sprite de los objetos que pueden haber por el mapa.jpg'));
  const { w, h, data } = img;
  const seen = new Uint8Array(w * h);
  const comps = [];
  for (let p = 0; p < w * h; p++) {
    if (data[p * 4 + 3] === 0 || seen[p]) continue;
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    let area = 0;
    const stack = [p];
    seen[p] = 1;
    while (stack.length) {
      const c = stack.pop();
      const x = c % w;
      const y = (c - x) / w;
      area++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x > 0 && !seen[c - 1] && data[(c - 1) * 4 + 3] !== 0) { seen[c - 1] = 1; stack.push(c - 1); }
      if (x < w - 1 && !seen[c + 1] && data[(c + 1) * 4 + 3] !== 0) { seen[c + 1] = 1; stack.push(c + 1); }
      if (y > 0 && !seen[c - w] && data[(c - w) * 4 + 3] !== 0) { seen[c - w] = 1; stack.push(c - w); }
      if (y < h - 1 && !seen[c + w] && data[(c + w) * 4 + 3] !== 0) { seen[c + w] = 1; stack.push(c + w); }
    }
    if (area > 150) comps.push({ x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, area });
  }
  comps.sort((a, b) => (a.y - b.y) || (a.x - b.x));
  comps.forEach((c, i) => {
    const rect = { x: c.x, y: c.y, w: c.w, h: c.h };
    cropPix(img, rect, 4).save(path.join(OUT, `prop-${String(i + 1).padStart(2, '0')}-raw.png`));
    const targetW = Math.min(48, Math.round(c.w / 6));
    const targetH = Math.max(1, Math.round((c.h / c.w) * targetW));
    resample(img, rect, targetW, targetH).save(path.join(OUT, `prop-${String(i + 1).padStart(2, '0')}-48.png`));
    // Game-ready copy at a playable display height (aspect preserved). The
    // lab page uses these same files but shows the raw crops instead.
    const gameH = GAME_PROP_HEIGHTS[i] ?? 32;
    const gameW = Math.max(1, Math.round((c.w / c.h) * gameH));
    resample(img, rect, gameW, gameH).save(path.join(GAME, `prop-${String(i + 1).padStart(2, '0')}.png`));
    console.log(`[prop ${String(i + 1).padStart(2, '0')}] ${c.w}x${c.h} area=${c.area} -> ${targetW}x${targetH}`);
  });
}

console.log(`\nListo: ${OUT}`);
