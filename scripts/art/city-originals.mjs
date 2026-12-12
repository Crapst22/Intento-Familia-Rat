// Original pixel art drawn from scratch for everything that is NOT in the
// reference JPGs (NPCs, their portraits, functional props, UI and FX).
// Palette sampled from the references in /refs (snow #dfeafd, cobble #978b8d,
// ice #a9c8e8, prop browns #705030/#905030, darks #303030), not copied pixels.
import { Pix, mulberry32 } from '../lib/pixel.mjs';

const INK = '#2e2a33';
const SNOW = '#dfeafd';
const SNOW_HI = '#f4f8ff';
const SNOW_LO = '#b9cdee';
const COBBLE = '#978b8d';
const COBBLE_DK = '#6f6b7a';
const COBBLE_LT = '#c4c9d6';
const ICE = '#a9c8e8';
const WOOD = '#8a5a34';
const WOOD_LT = '#b77540';
const WOOD_DK = '#5f3c23';
const BROWN = '#705030';
const SKIN = '#f0c297';
const SKIN_SH = '#d9a06b';
const PINE = '#37594a';
const PINE_DK = '#22332e';
const PINE_LT = '#4a7260';
const AMBER = '#ffb347';
const AMBER_LT = '#ffe39a';
const RED = '#c94f4f';
const rng = mulberry32(7331);

function rect(p, x, y, w, h, c) { p.rect(x, y, w, h, c); }
function speckles(p, x0, y0, w, h, colors, n) {
  for (let i = 0; i < n; i++) p.set(x0 + Math.floor(rng() * w), y0 + Math.floor(rng() * h), colors[Math.floor(rng() * colors.length)]);
}

// ---------------------------------------------------------------- characters
// 16x24 chibi, down-facing idle (2 frames). Drawn with rectangles/ellipses:
// chunky winter coats, scarves, hats and snow trims matching the references.
function drawCharFrame(p, ox, kind, frame) {
  const step = frame === 1 ? 1 : 0;
  const skin = kind === 'spirit' ? '#f2f7ff' : SKIN;
  const coat = kind === 'elder' ? '#5a6d8a' : kind === 'villager' ? '#6d7a4a' : '#dfeafd';
  const coatDk = kind === 'elder' ? '#42536e' : kind === 'villager' ? '#52603a' : '#b9cdee';

  // legs / boots (spirit has a wispy robe hem instead)
  if (kind === 'spirit') {
    for (let y = 17; y < 22; y++) rect(p, ox + 4 + (y - 17), y, 4, 1, y % 2 ? '#cfe4fb' : '#eef5ff');
    rect(p, ox + 10, 18, 3, 3, '#cfe4fb');
    rect(p, ox + 4, 22, 3, 1, '#bcd9f8');
  } else {
    rect(p, ox + 4, 20, 3, 2, WOOD_DK);
    rect(p, ox + 9, 20 - step, 3, 2, WOOD_DK);
    rect(p, ox + 4, 22 - step, 3, 1, INK);
    rect(p, ox + 9, 22 - (frame === 1 ? 0 : step), 3, 1, INK);
  }

  // coat body (trapezoid wider at the hem) with outline
  for (let row = 0; row < 9; row++) {
    const y = 11 + row;
    const half = 4 + Math.floor(row / 3);
    rect(p, ox + 8 - half - 1, y, half * 2 + 2, 1, INK);
    rect(p, ox + 8 - half, y, half * 2, 1, row % 3 === 2 ? coatDk : coat);
  }
  // arms
  rect(p, ox + 2, 12, 2, 6, coatDk);
  rect(p, ox + 12, 12 + step, 2, 6, coatDk);
  rect(p, ox + 2, 18, 2, 1, skin);
  rect(p, ox + 12, 18 + step, 2, 1, skin);
  // belt + snow trim on the hem
  rect(p, ox + 4, 16, 8, 1, kind === 'spirit' ? '#9bb8e8' : WOOD_DK);
  rect(p, ox + 5, 19, 6, 1, SNOW_LO);

  if (kind === 'villager') { // apron + mustard scarf
    rect(p, ox + 6, 12, 4, 7, '#d8b57c');
    rect(p, ox + 5, 9, 6, 2, '#d9a03c');
    rect(p, ox + 5, 9, 6, 1, AMBER_LT);
  }
  if (kind === 'elder') { // cream scarf + walking staff
    rect(p, ox + 5, 10, 6, 1, '#e8dcc0');
    p.line(ox + 14, 9, ox + 14, 23, BROWN);
    p.line(ox + 14, 9, ox + 15, 8, BROWN);
  }

  // head
  p.ellipse(ox + 8, 6, 4, 4, INK);
  p.ellipse(ox + 8, 6, 3, 3, skin);
  if (kind === 'spirit') {
    p.ellipse(ox + 8, 5, 3, 3, '#f8fbff');
    p.set(ox + 6, 6, '#6d5bb0'); p.set(ox + 9, 6, '#6d5bb0');
    // long violet hair framing the face
    rect(p, ox + 3, 3, 2, 9, '#9bb8e8');
    rect(p, ox + 11, 3, 2, 9, '#9bb8e8');
    rect(p, ox + 4, 2, 8, 2, '#b6a2ee');
    speckles(p, ox + 3, 12, 10, 6, ['#b6a2ee', SNOW_HI], 4);
  } else {
    p.set(ox + 6, 6, INK); p.set(ox + 9, 6, INK);
    p.set(ox + 7, 8, SKIN_SH);
    if (kind === 'elder') {
      // white beard
      for (let row = 0; row < 5; row++) rect(p, ox + 5 + Math.floor(row / 2), 8 + row, 6 - Math.floor(row / 2) * 2, 1, row % 2 ? '#e8eef4' : SNOW_HI);
      // brown winter hat with snow
      rect(p, ox + 3, 1, 10, 3, BROWN);
      rect(p, ox + 3, 1, 10, 1, SNOW_HI);
      rect(p, ox + 4, 4, 8, 1, WOOD_DK);
    } else {
      // brown hair + fringe
      rect(p, ox + 4, 3, 8, 2, '#6b4a2c');
      rect(p, ox + 4, 5, 1, 2, '#6b4a2c');
      rect(p, ox + 11, 5, 1, 2, '#6b4a2c');
      p.set(ox + 7, 8, SKIN_SH); p.set(ox + 8, 8, SKIN_SH);
    }
  }
}

export function makeElderSheet() { const p = new Pix(32, 24); drawCharFrame(p, 0, 'elder', 0); drawCharFrame(p, 16, 'elder', 1); return p; }
export function makeVillagerSheet() { const p = new Pix(32, 24); drawCharFrame(p, 0, 'villager', 0); drawCharFrame(p, 16, 'villager', 1); return p; }
export function makeSpiritSheet() { const p = new Pix(32, 24); drawCharFrame(p, 0, 'spirit', 0); drawCharFrame(p, 16, 'spirit', 1); return p; }

// Portraits (32x32, shown scaled up in the dialogue panel)
function drawPortrait(p, kind) {
  const skin = kind === 'spirit' ? '#f2f7ff' : SKIN;
  const coat = kind === 'elder' ? '#5a6d8a' : kind === 'villager' ? '#6d7a4a' : '#dfeafd';
  rect(p, 4, 26, 24, 6, INK);
  rect(p, 5, 26, 22, 6, coat);
  rect(p, 5, 26, 22, 1, SNOW_LO);
  if (kind === 'spirit') {
    p.ellipse(16, 15, 11, 13, '#9bb8e8');
    p.ellipse(16, 15, 9, 11, skin);
    rect(p, 7, 4, 18, 3, '#b6a2ee');
  } else {
    p.ellipse(16, 14, 9, 10, INK);
    p.ellipse(16, 14, 8, 9, skin);
  }
  p.set(12, 14, INK); p.set(13, 14, INK); p.set(19, 14, INK); p.set(20, 14, INK);
  if (kind === 'spirit') {
    p.set(12, 15, '#6d5bb0'); p.set(19, 15, '#6d5bb0');
    rect(p, 14, 20, 4, 1, '#9bb8e8');
    speckles(p, 4, 4, 24, 24, ['#b6a2ee', SNOW_HI], 6);
  } else if (kind === 'elder') {
    for (let row = 0; row < 8; row++) rect(p, 10 + Math.floor(row / 2), 18 + row, 12 - Math.floor(row / 2) * 2, 1, row % 2 ? '#e8eef4' : SNOW_HI);
    rect(p, 6, 2, 20, 5, BROWN);
    rect(p, 6, 2, 20, 1, SNOW_HI);
    rect(p, 8, 7, 16, 2, WOOD_DK);
    rect(p, 10, 24, 12, 2, '#e8dcc0');
  } else {
    rect(p, 8, 5, 16, 5, '#6b4a2c');
    rect(p, 7, 9, 3, 6, '#6b4a2c');
    rect(p, 22, 9, 3, 6, '#6b4a2c');
    p.set(16, 17, SKIN_SH); p.set(15, 17, SKIN_SH);
    rect(p, 14, 20, 4, 1, SKIN_SH);
    rect(p, 9, 24, 14, 3, '#d9a03c');
    rect(p, 9, 24, 14, 1, AMBER_LT);
  }
}
export function makeElderPortrait() { const p = new Pix(32, 32); drawPortrait(p, 'elder'); return p; }
export function makeVillagerPortrait() { const p = new Pix(32, 32); drawPortrait(p, 'villager'); return p; }
export function makeSpiritPortrait() { const p = new Pix(32, 32); drawPortrait(p, 'spirit'); return p; }

// ------------------------------------------------------------------- nature
export function makeTree() {
  const p = new Pix(48, 64);
  p.ellipse(24, 61, 14, 3, [40, 36, 44, 90]);
  rect(p, 20, 34, 9, 28, INK);
  rect(p, 21, 34, 7, 27, '#7a4d2e');
  rect(p, 22, 37, 3, 20, '#96643d');
  p.line(22, 56, 17, 60, INK); p.line(27, 56, 32, 60, INK);
  const layers = [[8, 34, 16], [13, 26, 13], [17, 18, 10], [20, 10, 7]];
  for (const [top, , w] of layers) {
    const cy0 = top;
    for (let row = 0; row < 9; row++) {
      const y = cy0 + row;
      const half = Math.floor((w * (row + 1)) / 9);
      rect(p, 24 - half - 1, y, half * 2, 1, INK);
      rect(p, 24 - half, y, half * 2 - 1, 1, row % 3 === 2 ? PINE_LT : PINE);
      if (row < 3) rect(p, 24 - half, y, Math.max(1, half - 1), 1, SNOW_HI);
    }
  }
  rect(p, 22, 4, 4, 6, PINE_DK);
  p.set(23, 3, SNOW_HI); p.set(24, 3, SNOW_HI);
  speckles(p, 10, 10, 28, 30, [SNOW_HI, PINE_DK], 16);
  return p;
}

export function makeBush() {
  const p = new Pix(26, 20);
  p.ellipse(13, 18, 10, 2, [40, 36, 44, 90]);
  for (const [x, y, r] of [[8, 12, 7], [17, 11, 7], [13, 8, 7]]) {
    p.circle(x, y, r + 1, PINE_DK);
    p.circle(x, y, r, PINE);
    p.circle(x - 1, y - 3, Math.max(2, r - 3), SNOW_LO);
  }
  speckles(p, 5, 5, 16, 12, [SNOW_HI, RED], 8);
  return p;
}

export function makeRock() {
  const p = new Pix(20, 14);
  p.ellipse(10, 12, 8, 2, [40, 36, 44, 90]);
  rect(p, 3, 5, 14, 7, INK);
  rect(p, 4, 6, 12, 5, COBBLE);
  rect(p, 5, 6, 7, 2, COBBLE_LT);
  rect(p, 5, 10, 12, 1, COBBLE_DK);
  rect(p, 6, 4, 8, 1, SNOW_HI);
  p.line(12, 7, 14, 9, COBBLE_DK);
  return p;
}

export function makeStump() {
  const p = new Pix(20, 16);
  p.ellipse(10, 14, 7, 2, [40, 36, 44, 90]);
  rect(p, 4, 6, 12, 8, INK);
  rect(p, 5, 7, 10, 6, '#7a4d2e');
  p.ellipse(10, 6, 5, 2, '#a06b3e');
  p.ellipse(10, 6, 3, 1, '#c08a52');
  rect(p, 5, 5, 10, 1, SNOW_HI);
  p.line(7, 9, 6, 13, WOOD_DK);
  return p;
}

export function makeFallenLog() {
  const p = new Pix(32, 16);
  p.ellipse(16, 13, 14, 2, [40, 36, 44, 90]);
  rect(p, 2, 6, 28, 7, INK);
  rect(p, 3, 7, 26, 5, '#7a4d2e');
  rect(p, 3, 7, 26, 2, '#96643d');
  p.ellipse(29, 9, 2, 3, '#c08a52');
  p.ellipse(29, 9, 1, 2, '#e0b57c');
  rect(p, 4, 5, 20, 1, SNOW_HI);
  return p;
}

export function makeGrassTuft() {
  const p = new Pix(12, 9);
  for (let i = 0; i < 5; i++) {
    const x = 1 + i * 2;
    p.line(x, 8, x + (i % 2 ? 1 : -1), 8 - (3 + (i % 3)), '#87a8cc');
    p.set(x + (i % 2 ? 1 : -1), 7 - (3 + (i % 3)), SNOW_HI);
  }
  return p;
}

export function makeMushroomCluster() {
  const p = new Pix(16, 14);
  for (const [x, y] of [[4, 9], [9, 6], [12, 10]]) {
    rect(p, x - 1, y + 2, 3, 3, '#e8d6ae');
    p.ellipse(x, y + 1, 3, 2, INK);
    p.ellipse(x, y, 3, 2, '#c85d4b');
    p.set(x - 1, y - 1, SNOW_HI);
  }
  return p;
}

export function makeFlowerPatch(variant) {
  const p = new Pix(18, 11);
  p.ellipse(9, 8, 8, 3, SNOW_LO);
  p.ellipse(9, 7, 8, 3, '#cfe0f8');
  const petal = ['#f4ead2', '#f7d96d', '#eaa3b8'][variant % 3];
  for (const [x, y] of [[4, 6], [9, 4], [13, 6], [7, 8]]) {
    p.set(x, y - 1, petal); p.set(x - 1, y, petal); p.set(x + 1, y, petal); p.set(x, y, '#f0c05a');
  }
  return p;
}

export function makePebbles() {
  const p = new Pix(14, 8);
  for (const [x, y, w] of [[1, 4, 4], [6, 2, 5], [10, 5, 3]]) {
    rect(p, x, y, w, 3, COBBLE_DK);
    rect(p, x, y, w, 1, COBBLE_LT);
    p.set(x + 1, y - 1, SNOW_HI);
  }
  return p;
}

export function makeLilyPad() {
  const p = new Pix(14, 10);
  p.ellipse(7, 5, 6, 3, '#3f7f4c');
  p.ellipse(7, 5, 5, 2, '#5a9c5e');
  rect(p, 11, 4, 2, 2, [0, 0, 0, 0]);
  rect(p, 3, 2, 4, 1, SNOW_HI);
  return p;
}

export function makeCattail() {
  const p = new Pix(12, 24);
  for (const x of [3, 8]) {
    p.line(x, 23, x - 1, 6, '#8aa3c8');
    rect(p, x - 1, 3, 3, 6, '#7d6a3d');
    p.set(x, 2, '#a08a52');
    p.set(x, 8, SNOW_HI);
  }
  return p;
}

export function makeBerryBush(full) {
  const p = makeBush();
  if (full) speckles(p, 5, 5, 16, 11, [RED, '#e26a5a'], 10);
  return p;
}

// ------------------------------------------------------------------ built
export function makeHouse() {
  const p = new Pix(64, 60);
  p.ellipse(32, 57, 27, 4, [40, 36, 44, 90]);
  rect(p, 9, 27, 46, 31, INK);
  rect(p, 11, 29, 42, 28, '#d8b57c');
  rect(p, 12, 30, 40, 5, '#e2c38c');
  rect(p, 11, 29, 2, 28, WOOD_DK);
  rect(p, 51, 29, 2, 28, WOOD_DK);
  rect(p, 11, 44, 42, 2, WOOD_DK);
  rect(p, 20, 31, 2, 26, WOOD_DK);
  for (let i = 0; i < 16; i++) p.set(13 + (i * 7) % 38, 33 + (i * 5) % 22, '#c9a46c');
  // pitched roof with a snow blanket (trapezoid layers)
  for (let row = 0; row < 10; row++) {
    const y = 10 + row * 2;
    const half = 6 + row * 2;
    rect(p, 32 - half - 1, y, half * 2 + 2, 2, INK);
    rect(p, 32 - half, y, half * 2, 2, row % 2 ? '#9a5d33' : '#b77540');
  }
  for (let row = 0; row < 4; row++) rect(p, 32 - 12 - row * 2, 10 + row * 2, 24 + row * 4, 1, row < 2 ? SNOW_HI : '#dbe9fb');
  rect(p, 44, 6, 7, 12, INK);
  rect(p, 45, 7, 5, 10, '#8b7c6a');
  rect(p, 45, 5, 5, 2, SNOW_HI);
  rect(p, 26, 41, 13, 17, INK);
  rect(p, 27, 42, 11, 16, '#7a4b2c');
  rect(p, 28, 43, 9, 15, '#8f5b34');
  p.set(36, 50, '#e0b25e');
  rect(p, 38, 37, 10, 9, INK);
  rect(p, 39, 38, 8, 7, '#f3c96b');
  rect(p, 40, 39, 6, 5, '#ffdf96');
  p.line(43, 38, 43, 44, WOOD);
  return p;
}

export function makeWell() {
  const p = new Pix(34, 36);
  p.ellipse(17, 33, 13, 3, [40, 36, 44, 90]);
  p.ellipse(17, 28, 12, 5, INK);
  p.ellipse(17, 27, 11, 4, '#8e8675');
  p.ellipse(17, 27, 8, 2, '#20242e');
  rect(p, 6, 12, 3, 15, WOOD_DK);
  rect(p, 25, 12, 3, 15, WOOD_DK);
  for (let row = 0; row < 4; row++) rect(p, 4 + row * 3, 5 + row * 2, 26 - row * 6, 2, row < 2 ? SNOW_HI : '#b77540');
  rect(p, 13, 18, 8, 7, INK);
  rect(p, 14, 19, 6, 5, '#7a4b2c');
  p.line(17, 13, 17, 18, INK);
  return p;
}

export function makeFence() {
  const p = new Pix(16, 26);
  rect(p, 0, 10, 16, 3, WOOD_DK);
  rect(p, 0, 19, 16, 3, WOOD_DK);
  rect(p, 1, 4, 4, 22, INK); rect(p, 2, 4, 2, 21, WOOD);
  rect(p, 11, 4, 4, 22, INK); rect(p, 12, 4, 2, 21, WOOD);
  rect(p, 1, 3, 4, 1, SNOW_HI); rect(p, 11, 3, 4, 1, SNOW_HI);
  rect(p, 0, 9, 16, 1, SNOW_HI);
  return p;
}

export function makeSign() {
  const p = new Pix(18, 26);
  rect(p, 8, 8, 3, 18, INK);
  rect(p, 9, 8, 1, 17, WOOD);
  rect(p, 1, 2, 16, 8, INK);
  rect(p, 2, 3, 14, 6, '#a5743f');
  rect(p, 2, 5, 14, 1, '#c08c51');
  rect(p, 1, 1, 16, 1, SNOW_HI);
  p.set(4, 4, INK); p.set(13, 4, INK);
  p.line(4, 6, 13, 6, WOOD_DK);
  return p;
}

export function makeLanternPost() {
  const p = new Pix(16, 38);
  rect(p, 6, 12, 4, 26, INK);
  rect(p, 7, 12, 2, 25, '#4a4038');
  rect(p, 2, 10, 12, 3, INK);
  rect(p, 2, 9, 12, 1, SNOW_HI);
  rect(p, 4, 13, 8, 10, INK);
  rect(p, 5, 14, 6, 8, '#f3c96b');
  rect(p, 6, 16, 4, 5, '#ffdf96');
  rect(p, 4, 12, 8, 1, SNOW_HI);
  p.line(8, 13, 8, 10, INK);
  return p;
}

export function makeChest(open) {
  const p = new Pix(22, 20);
  rect(p, 1, 9, 20, 10, INK);
  rect(p, 2, 10, 18, 8, WOOD);
  rect(p, 2, 13, 18, 1, WOOD_LT);
  if (!open) {
    p.ellipse(11, 9, 10, 6, INK);
    p.ellipse(11, 8, 9, 5, '#96683d');
    rect(p, 2, 5, 18, 1, SNOW_HI);
  } else {
    rect(p, 2, 1, 18, 5, '#96683d');
    rect(p, 2, 1, 18, 1, SNOW_HI);
    rect(p, 5, 7, 12, 2, '#ffdf96');
  }
  rect(p, 4, 9, 2, 10, '#6f6b7a');
  rect(p, 16, 9, 2, 10, '#6f6b7a');
  rect(p, 9, 10, 4, 5, INK);
  rect(p, 10, 11, 2, 3, AMBER);
  return p;
}

export function makeTorch(lit) {
  const p = new Pix(lit ? 32 : 16, 32);
  const ox = lit ? 8 : 0;
  p.line(ox + 8, 31, ox + 8, 14, WOOD_DK, 2);
  rect(p, ox + 5, 10, 6, 6, INK);
  rect(p, ox + 6, 11, 4, 4, lit ? '#8a4a2a' : '#6f6b7a');
  if (lit) {
    p.ellipse(ox + 8, 7, 5, 7, '#ff7b2e');
    p.ellipse(ox + 8, 8, 3, 5, AMBER);
    p.ellipse(ox + 8, 9, 2, 3, '#ffe39a');
    p.set(ox + 8, 2, '#ff7b2e');
  }
  return p;
}

export function makePost() {
  const p = new Pix(14, 36);
  rect(p, 5, 4, 4, 32, INK);
  rect(p, 6, 4, 2, 31, WOOD);
  rect(p, 1, 4, 12, 3, INK);
  rect(p, 2, 5, 10, 1, WOOD_LT);
  rect(p, 1, 3, 12, 1, SNOW_HI);
  rect(p, 5, 12, 4, 2, '#c9a45a');
  rect(p, 5, 16, 4, 2, '#c9a45a');
  return p;
}

export function makeBlock() {
  const p = new Pix(18, 18);
  rect(p, 1, 3, 16, 14, INK);
  rect(p, 2, 4, 14, 12, COBBLE);
  rect(p, 2, 4, 14, 2, COBBLE_LT);
  rect(p, 2, 2, 14, 1, SNOW_HI);
  p.line(5, 8, 9, 12, COBBLE_DK);
  return p;
}

export function makePlate(on) {
  const p = new Pix(18, 12);
  p.ellipse(9, 7, 8, 4, INK);
  p.ellipse(9, 6, 7, 3, COBBLE);
  p.ellipse(9, 5, 6, 2, COBBLE_LT);
  if (on) { rect(p, 7, 4, 4, 1, AMBER); p.set(9, 6, AMBER_LT); }
  else { rect(p, 7, 4, 4, 1, COBBLE_DK); }
  rect(p, 3, 3, 5, 1, SNOW_HI);
  return p;
}

export function makeDoor(open) {
  const p = new Pix(36, 54);
  rect(p, 4, 2, 28, 52, INK);
  rect(p, 6, 4, 24, 48, '#8f8b99');
  rect(p, 6, 4, 24, 2, SNOW_HI);
  if (!open) {
    rect(p, 11, 8, 14, 44, INK);
    rect(p, 12, 9, 12, 42, '#7a4b2c');
    rect(p, 12, 16, 12, 2, WOOD_DK);
    rect(p, 12, 30, 12, 2, WOOD_DK);
    rect(p, 17, 9, 2, 42, '#8f5b34');
    p.set(22, 30, '#e0b25e');
  } else {
    rect(p, 11, 8, 14, 44, '#14161e');
    rect(p, 25, 10, 5, 42, '#7a4b2c');
    rect(p, 26, 11, 3, 40, '#8f5b34');
  }
  return p;
}

export function makeTablet() {
  const p = new Pix(22, 30);
  rect(p, 2, 3, 18, 26, INK);
  rect(p, 3, 4, 16, 24, '#9a97a3');
  rect(p, 3, 4, 16, 2, COBBLE_LT);
  rect(p, 3, 2, 16, 1, SNOW_HI);
  rect(p, 6, 9, 10, 1, '#6d5b32');
  rect(p, 9, 12, 4, 6, '#6d5b32');
  p.set(11, 15, AMBER);
  rect(p, 6, 21, 10, 1, '#6d5b32');
  return p;
}

export function makeAltar() {
  const p = new Pix(30, 40);
  rect(p, 3, 30, 24, 8, INK);
  rect(p, 4, 31, 22, 6, COBBLE);
  rect(p, 8, 18, 14, 13, INK);
  rect(p, 9, 19, 12, 11, COBBLE);
  rect(p, 9, 19, 12, 2, COBBLE_LT);
  rect(p, 2, 12, 26, 6, INK);
  rect(p, 3, 13, 24, 4, '#8f8b99');
  rect(p, 3, 11, 24, 2, SNOW_HI);
  // amber crystal on top
  p.ellipse(15, 8, 4, 5, INK);
  p.ellipse(15, 8, 3, 4, AMBER);
  p.set(14, 6, AMBER_LT); p.set(15, 9, '#d97a2a');
  rect(p, 12, 22, 6, 1, '#6d5b32');
  rect(p, 14, 24, 2, 4, '#6d5b32');
  p.set(15, 26, AMBER);
  return p;
}

export function makeStatue() {
  const p = new Pix(28, 44);
  rect(p, 6, 36, 16, 7, INK);
  rect(p, 7, 37, 14, 5, COBBLE);
  rect(p, 7, 36, 14, 1, SNOW_HI);
  for (let row = 0; row < 12; row++) {
    const y = 20 + row;
    const half = 4 + Math.floor(row / 4);
    rect(p, 14 - half - 1, y, half * 2 + 2, 1, INK);
    rect(p, 14 - half, y, half * 2, 1, row % 4 === 3 ? '#7d7a8a' : '#9a97a3');
  }
  p.ellipse(14, 14, 6, 7, INK);
  p.ellipse(14, 14, 5, 6, '#a8a5b2');
  rect(p, 10, 18, 8, 2, SNOW_HI);
  rect(p, 20, 24, 4, 5, INK);
  rect(p, 21, 25, 2, 3, AMBER);
  p.set(12, 13, INK); p.set(16, 13, INK);
  return p;
}

export function makeBramble() {
  const p = new Pix(26, 24);
  const r2 = mulberry32(41);
  for (let i = 0; i < 14; i++) {
    const x = 3 + Math.floor(r2() * 20);
    const y = 20 - Math.floor(r2() * 14);
    p.line(x, 22, x + (r2() > 0.5 ? 4 : -4), y, r2() > 0.5 ? '#4a3b26' : '#5f4a2c');
  }
  speckles(p, 3, 6, 20, 8, [SNOW_HI], 6);
  p.ellipse(13, 22, 11, 2, [40, 36, 44, 70]);
  return p;
}

export function makePot() {
  const p = new Pix(14, 18);
  rect(p, 3, 3, 8, 2, INK);
  rect(p, 4, 2, 6, 2, '#b06a48');
  rect(p, 4, 2, 6, 1, SNOW_HI);
  p.ellipse(7, 10, 5, 6, INK);
  p.ellipse(7, 10, 4, 5, '#b06a48');
  p.ellipse(6, 9, 2, 3, '#c98a54');
  rect(p, 3, 15, 8, 2, '#8a4f32');
  return p;
}

export function makeBarrel() {
  const p = new Pix(16, 22);
  rect(p, 3, 2, 10, 19, INK);
  rect(p, 4, 3, 8, 17, WOOD);
  rect(p, 4, 3, 2, 17, WOOD_LT);
  rect(p, 3, 7, 10, 2, '#5a5e6a');
  rect(p, 3, 14, 10, 2, '#5a5e6a');
  rect(p, 4, 1, 8, 1, SNOW_HI);
  return p;
}

export function makeCampfire() {
  const p = new Pix(28, 22);
  p.ellipse(14, 19, 12, 3, [40, 36, 44, 80]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.set(14 + Math.cos(a) * 10, 17 + Math.sin(a) * 3, COBBLE_DK); }
  p.line(8, 18, 19, 14, WOOD_DK, 2);
  p.line(20, 18, 9, 14, '#7a4b2c', 2);
  p.ellipse(14, 11, 4, 6, '#ff7b2e');
  p.ellipse(14, 12, 2, 4, AMBER);
  p.set(14, 8, '#ffe39a');
  return p;
}

export function makeSpectralBridge() {
  const p = new Pix(64, 48);
  for (let row = 0; row < 6; row++) {
    const y = 4 + row * 7;
    for (let x = 2; x < 62; x++) p.set(x, y, [158, 140, 238, 110]);
    for (let x = 2; x < 62; x++) p.set(x, y + 1, [182, 162, 255, 90]);
    for (let x = 2; x < 62; x += 2) p.set(x, y + 2, [120, 105, 200, 80]);
  }
  return p;
}

// -------------------------------------------------------------------- UI/FX
export function makeHeart(full) {
  const p = new Pix(12, 11);
  const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
    if (rows[y][x] !== 'X') continue;
    // centre the 7-wide pattern in the 12-wide canvas
    p.set(x + 2, y + 1, full ? RED : '#5a3a3a');
    if (full && x === 2 && y === 1) p.set(x + 2, y + 1, '#e88a8a');
  }
  return p;
}

export function makeLampIcon(mode) {
  const p = new Pix(14, 18);
  rect(p, 3, 1, 8, 2, INK);
  rect(p, 6, 0, 2, 1, INK);
  rect(p, 2, 3, 10, 12, INK);
  const glass = mode === 'warm' ? '#ffb347' : '#b6a2ee';
  const glassHi = mode === 'warm' ? '#ffe39a' : '#e3d9ff';
  rect(p, 3, 4, 8, 10, glass);
  rect(p, 5, 6, 4, 6, glassHi);
  rect(p, 2, 15, 10, 2, INK);
  rect(p, 3, 2, 8, 1, SNOW_HI);
  return p;
}

export function makeBigLantern() {
  const p = new Pix(52, 68);
  rect(p, 20, 2, 12, 4, INK);
  p.ring(26, 4, 4, 1, INK);
  rect(p, 8, 10, 36, 4, INK);
  rect(p, 8, 9, 36, 1, SNOW_HI);
  rect(p, 12, 14, 28, 40, INK);
  rect(p, 14, 16, 24, 36, '#8a5a1e');
  rect(p, 16, 18, 20, 32, '#ffb347');
  rect(p, 20, 22, 12, 24, '#ffe39a');
  rect(p, 24, 28, 4, 14, '#fff6d8');
  rect(p, 10, 54, 32, 4, INK);
  rect(p, 14, 58, 24, 3, INK);
  rect(p, 16, 61, 20, 3, INK);
  rect(p, 22, 64, 8, 3, INK);
  speckles(p, 10, 8, 32, 4, [SNOW_HI], 6);
  return p;
}

export function makeWhipIcon() {
  const p = new Pix(16, 16);
  for (let r = 6; r >= 2; r -= 2) p.ring(7, 8, r, 1, r % 4 === 0 ? '#8a5a34' : '#6d7a4a');
  p.line(10, 5, 14, 2, WOOD_DK, 2);
  p.set(7, 8, '#c9a45a');
  return p;
}

export function makeScrollIcon() {
  const p = new Pix(14, 14);
  rect(p, 2, 3, 10, 8, INK);
  rect(p, 3, 4, 8, 6, '#e8dcc0');
  rect(p, 2, 3, 10, 1, '#c9b489');
  rect(p, 2, 10, 10, 1, '#c9b489');
  rect(p, 5, 6, 4, 1, '#8a5a34');
  rect(p, 5, 8, 4, 1, '#8a5a34');
  return p;
}

export function makeAmberShard() {
  const p = new Pix(12, 14);
  const rows = [[5, 2], [4, 4], [3, 6], [4, 8], [5, 10]];
  for (const [cx, w] of rows) rect(p, cx - Math.floor(w / 2), 1 + rows.findIndex((r) => r[0] === cx && r[1] === w) * 2, w, 2, AMBER);
  rect(p, 5, 2, 2, 8, AMBER_LT);
  rect(p, 7, 4, 2, 6, '#d97a2a');
  p.set(5, 1, SNOW_HI);
  return p;
}

export function makeGlow() {
  const p = new Pix(160, 160);
  const c = 80;
  for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) {
    const d = Math.hypot(x - c, y - c) / c;
    if (d >= 1) continue;
    const a = Math.pow(1 - d, 2.2);
    const i = (y * 160 + x) * 4;
    p.buf[i] = 255; p.buf[i + 1] = 214; p.buf[i + 2] = 140;
    p.buf[i + 3] = Math.round(200 * a);
  }
  return p;
}

export function makeSpark() {
  const p = new Pix(4, 4);
  p.set(1, 1, '#fff3c4'); p.set(2, 1, '#ffb347'); p.set(1, 2, '#ffb347'); p.set(2, 2, '#ff7b2e');
  return p;
}

export function makeEmber() {
  const p = new Pix(5, 5);
  p.circle(2, 2, 2, [255, 140, 60, 200]);
  p.set(2, 2, '#ffe39a');
  return p;
}

export function makeFog() {
  const p = new Pix(120, 64);
  const r2 = mulberry32(7);
  for (let i = 0; i < 26; i++) {
    const cx = 14 + Math.floor(r2() * 92);
    const cy = 18 + Math.floor(r2() * 28);
    const rad = 8 + Math.floor(r2() * 14);
    for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
      if (x * x + y * y > rad * rad) continue;
      const i4 = ((cy + y) * 120 + (cx + x)) * 4;
      if (i4 < 0 || i4 >= p.buf.length) continue;
      p.buf[i4] = 230; p.buf[i4 + 1] = 238; p.buf[i4 + 2] = 250;
      p.buf[i4 + 3] = Math.min(255, p.buf[i4 + 3] + 26);
    }
  }
  return p;
}

export function makeShadow() {
  const p = new Pix(20, 10);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 20; x++) {
    const d = Math.hypot((x - 10) / 9, (y - 5) / 4);
    if (d >= 1) continue;
    const i = (y * 20 + x) * 4;
    p.buf[i] = 30; p.buf[i + 1] = 26; p.buf[i + 2] = 38;
    p.buf[i + 3] = Math.round(120 * (1 - d));
  }
  return p;
}

export function makeSnowflake() {
  const p = new Pix(6, 6);
  const c = [240, 247, 255, 230];
  for (const [x, y] of [[2, 0], [3, 0], [2, 5], [3, 5], [0, 2], [0, 3], [5, 2], [5, 3], [2, 2], [3, 2], [2, 3], [3, 3], [1, 1], [4, 4], [4, 1], [1, 4]]) {
    const i = (y * 6 + x) * 4;
    p.buf[i] = c[0]; p.buf[i + 1] = c[1]; p.buf[i + 2] = c[2]; p.buf[i + 3] = c[3];
  }
  return p;
}
export const makeLeaf = makeSnowflake;

export function makeVignette() {
  const p = new Pix(480, 270);
  for (let y = 0; y < 270; y++) for (let x = 0; x < 480; x++) {
    const edge = Math.min(x, y, 479 - x, 269 - y);
    if (edge >= 70) continue;
    const a = Math.pow(1 - edge / 70, 1.6) * 165;
    const i = (y * 480 + x) * 4;
    p.buf[i] = 18; p.buf[i + 1] = 16; p.buf[i + 2] = 26;
    p.buf[i + 3] = Math.round(a);
  }
  return p;
}

export function makeLightShaft() {
  const p = new Pix(64, 110);
  for (let y = 0; y < 110; y++) for (let x = 0; x < 64; x++) {
    const d = Math.abs(x - (10 + y * 0.35));
    if (d > 15) continue;
    const i = (y * 64 + x) * 4;
    p.buf[i] = 255; p.buf[i + 1] = 230; p.buf[i + 2] = 170;
    p.buf[i + 3] = Math.round(46 * (1 - d / 15) * (1 - y / 130));
  }
  return p;
}

export function makeReticle() {
  const p = new Pix(17, 17);
  p.ring(8, 8, 6, 1, '#ffcf6a');
  for (const [x, y] of [[8, 0], [8, 1], [8, 15], [8, 16], [0, 8], [1, 8], [15, 8], [16, 8]]) p.set(x, y, '#ffcf6a');
  p.set(8, 8, '#fff3c4');
  return p;
}
