// Shared helpers for turning the hand-drawn reference JPGs in /refs into
// game-ready pixel art. The references fake transparency with a light
// checkerboard, so we flood fill that pattern away from the borders (interior
// whites, like snow on a roof, survive) and then resample with alpha-aware box
// filtering so no white halo leaks into the sprite edges.
import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import { Pix } from './pixel.mjs';

export const ROOT = path.resolve(import.meta.dirname, '..', '..');
export const REFS = path.join(ROOT, 'refs');
export const PROCESSED = path.join(REFS, 'processed');

export function decode(file) {
  const raw = jpeg.decode(fs.readFileSync(path.join(REFS, file)), {
    useTArray: true,
    formatAsRGBA: true,
  });
  return { w: raw.width, h: raw.height, data: raw.data };
}

export function asPix(img) {
  const p = new Pix(img.w, img.h);
  p.buf.set(img.data);
  return p;
}

function looksLikeBackground(data, i) {
  const r = data[i];
  const g = data[i + 1];
  const b = data[i + 2];
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  return mn > 182 && mx - mn < 28;
}

/** Removes the checkerboard background; returns { w, h, data } with alpha. */
export function keyBackground(img) {
  const { w, h, data } = img;
  const bg = new Uint8Array(w * h);
  const stack = [];
  const seed = (x, y) => {
    const p = y * w + x;
    if (bg[p] || !looksLikeBackground(data, p * 4)) return;
    bg[p] = 1;
    stack.push(p);
  };
  for (let x = 0; x < w; x++) {
    seed(x, 0);
    seed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    seed(0, y);
    seed(w - 1, y);
  }
  while (stack.length) {
    const p = stack.pop();
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) seed(x - 1, y);
    if (x < w - 1) seed(x + 1, y);
    if (y > 0) seed(x, y - 1);
    if (y < h - 1) seed(x, y + 1);
  }
  const out = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    if (bg[p]) continue;
    const i = p * 4;
    out[i] = data[i];
    out[i + 1] = data[i + 1];
    out[i + 2] = data[i + 2];
    out[i + 3] = 255;
  }
  return { w, h, data: out };
}

/** Tight bounds of the opaque pixels inside a region of `img`. */
export function bounds(img, x0 = 0, y0 = 0, x1 = img.w, y1 = img.h) {
  let minX = x1;
  let minY = y1;
  let maxX = x0 - 1;
  let maxY = y0 - 1;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (img.data[(y * img.w + x) * 4 + 3] === 0) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/** Copies a rectangle out of `img` into a fresh Pix. */
export function cropPix(img, rect, pad = 0) {
  const x = Math.max(0, rect.x - pad);
  const y = Math.max(0, rect.y - pad);
  const w = Math.min(img.w - x, rect.w + pad * 2);
  const h = Math.min(img.h - y, rect.h + pad * 2);
  const out = new Pix(w, h);
  const src = img.data || img.buf;
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const si = ((y + yy) * img.w + (x + xx)) * 4;
      const di = (yy * out.w + xx) * 4;
      out.buf[di] = src[si];
      out.buf[di + 1] = src[si + 1];
      out.buf[di + 2] = src[si + 2];
      out.buf[di + 3] = src[si + 3];
    }
  }
  return out;
}

/**
 * Alpha-aware box resample from `crop` (source pixels) into a dw x dh frame.
 * Pixels with too little coverage stay transparent, which keeps the silhouette
 * crisp instead of smearing a translucent fringe.
 */
export function resample(src, crop, dw, dh, keepAlpha = true) {
  const out = new Pix(dw, dh);
  const data = src.data || src.buf;
  const sx = crop.w / dw;
  const sy = crop.h / dh;
  for (let dy = 0; dy < dh; dy++) {
    const fy0 = crop.y + dy * sy;
    const fy1 = crop.y + (dy + 1) * sy;
    for (let dx = 0; dx < dw; dx++) {
      const fx0 = crop.x + dx * sx;
      const fx1 = crop.x + (dx + 1) * sx;
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      const iy0 = Math.floor(fy0);
      const iy1 = Math.ceil(fy1);
      const ix0 = Math.floor(fx0);
      const ix1 = Math.ceil(fx1);
      for (let y = iy0; y < iy1; y++) {
        for (let x = ix0; x < ix1; x++) {
          if (x < 0 || y < 0 || x >= src.w || y >= src.h) continue;
          if (x + 0.5 < fx0 || x + 0.5 >= fx1 || y + 0.5 < fy0 || y + 0.5 >= fy1) continue;
          const i = (y * src.w + x) * 4;
          if (keepAlpha && data[i + 3] === 0) continue;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          n++;
        }
      }
      if (n === 0) continue;
      const coverage = n / Math.max(1, (ix1 - ix0) * (iy1 - iy0));
      if (keepAlpha && coverage < 0.3) continue;
      out.set(dx, dy, [r / n, g / n, b / n, 255]);
    }
  }
  return out;
}

/** Integer nearest-neighbour preview for eyeballing tiny sprites. */
export function preview(img, factor = 6) {
  const out = new Pix(img.w * factor, img.h * factor);
  const src = img.data || img.buf;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      const i = (y * img.w + x) * 4;
      if (src[i + 3] === 0) continue;
      out.rect(x * factor, y * factor, factor, factor, [src[i], src[i + 1], src[i + 2], 255]);
    }
  }
  return out;
}

/**
 * Splits a 4x4 character sheet into cells. Returns per-cell source rects and
 * the union of the frame contents (shared by every frame so the walk cycle
 * does not jitter).
 */
export function sheetFrames(img, rows = 4, cols = 4) {
  const cw = img.w / cols;
  const ch = img.h / rows;
  const frames = [];
  for (let ry = 0; ry < rows; ry++) {
    for (let cx = 0; cx < cols; cx++) {
      const x0 = Math.round(cx * cw);
      const x1 = Math.round((cx + 1) * cw);
      const y0 = Math.round(ry * ch);
      const y1 = Math.round((ry + 1) * ch);
      frames.push({ ry, cx, x0, y0, x1, y1, bb: bounds(img, x0, y0, x1, y1) });
    }
  }
  return frames;
}

/**
 * Resamples a 4x4 sheet into frames of tw x th, using one shared transform for
 * all 16 cells (same scale, same baseline) so the animation is stable.
 */
export function packSheet(img, frames, tw, th, pad = 1) {
  let ux0 = Infinity;
  let uy0 = Infinity;
  let ux1 = -Infinity;
  let uy1 = -Infinity;
  for (const f of frames) {
    if (!f.bb) continue;
    ux0 = Math.min(ux0, f.bb.x - f.x0);
    uy0 = Math.min(uy0, f.bb.y - f.y0);
    ux1 = Math.max(ux1, f.bb.x - f.x0 + f.bb.w);
    uy1 = Math.max(uy1, f.bb.y - f.y0 + f.bb.h);
  }
  if (!Number.isFinite(ux0)) return { sheet: new Pix(tw * 4, th * 4), scale: 0 };
  const uw = ux1 - ux0;
  const uh = uy1 - uy0;
  const scale = Math.min((tw - pad * 2) / uw, (th - pad * 2) / uh);
  const sheet = new Pix(tw * 4, th * 4);
  frames.forEach((f, i) => {
    const crop = { x: f.x0 + ux0, y: f.y0 + uy0, w: uw, h: uh };
    const cell = resample(img, crop, tw, th);
    const dx = (i % 4) * tw;
    const dy = Math.floor(i / 4) * th;
    const src = cell.buf;
    for (let y = 0; y < th; y++) {
      for (let x = 0; x < tw; x++) {
        const si = (y * tw + x) * 4;
        if (src[si + 3] === 0) continue;
        const ti = ((dy + y) * sheet.w + dx + x) * 4;
        sheet.buf[ti] = src[si];
        sheet.buf[ti + 1] = src[si + 1];
        sheet.buf[ti + 2] = src[si + 2];
        sheet.buf[ti + 3] = src[si + 3];
      }
    }
  });
  return { sheet, scale, union: { ux0, uy0, uw, uh } };
}
