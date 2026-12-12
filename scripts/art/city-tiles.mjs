// Snowy-city tileset drawn from scratch (no copied pixels): snow drifts,
// rounded cobble cells, cracked ice, wood planks and brick stonework.
// Palette sampled from the reference grounds/props in /refs:
// snow #dfeafd, cobble #978b8d, ice #a9c8e8, wood browns, darks #303030.
import { Pix, mulberry32 } from '../lib/pixel.mjs';

const T = {
  GRASS: 0, GRASS_FLOWERS: 1, GRASS_DAISIES: 2, GRASS_TUFT: 3, GRASS_DARK: 4,
  GRASS_PINK: 5, GRASS_STONE: 6, PATH: 7, PATH_PEBBLE: 8, PATH_DARK: 9,
  CLEARING: 10, CLOVER: 11, MUSHROOM: 12, PATH_LEAF: 13, WATER: 14,
  WATER_DEEP: 15, WATER_FOAM: 16, REEDS: 17, WOOD: 18, WOOD_DARK: 19,
  STONE: 20, STONE_CRACK: 21, STONE_MOSS: 22, WALL: 23, WALL_ALT: 24,
  CLIFF: 25, ABYSS: 26, ABYSS_SPECK: 27, ROOTS: 28, TALL_GRASS: 29,
  GRASS_SUN: 30, FOREST_FLOOR: 31, PATH_MOSS: 32, STONE_RUNE: 33, WATER_LILY: 34,
};

const INK = '#3a3f4a';
const SNOW = '#dfeafd';
const SNOW_HI = '#f4f8ff';
const SNOW_LO = '#bcd2f0';
const COBBLE = '#978b8d';
const COBBLE_DK = '#6f6b7a';
const COBBLE_LT = '#b8b4c2';

function snowTile(rng, base = SNOW) {
  const p = new Pix(16, 16);
  p.rect(0, 0, 16, 16, base);
  for (let i = 0; i < 26; i++) p.set(Math.floor(rng() * 16), Math.floor(rng() * 16), rng() > 0.5 ? SNOW_LO : '#e6eefc');
  // soft drift shading
  p.ellipse(4 + Math.floor(rng() * 9), 4 + Math.floor(rng() * 9), 4, 2, '#ccdaf5');
  p.ellipse(3 + Math.floor(rng() * 10), 11 + Math.floor(rng() * 3), 5, 2, '#eef4ff');
  for (let i = 0; i < 3; i++) p.set(Math.floor(rng() * 16), Math.floor(rng() * 16), '#ffffff');
  return p;
}

function flowerDots(p, rng, petal, n) {
  for (let i = 0; i < n; i++) {
    const x = 2 + Math.floor(rng() * 12);
    const y = 2 + Math.floor(rng() * 12);
    p.set(x - 1, y, petal); p.set(x + 1, y, petal); p.set(x, y - 1, petal); p.set(x, y + 1, petal);
    p.set(x, y, '#f0c05a');
    p.set(x, y + 1, '#8aa3c8');
  }
}

function cobbleTile(rng, dark = false) {
  const p = new Pix(16, 16);
  p.rect(0, 0, 16, 16, dark ? '#857a80' : COBBLE);
  // rounded cobble cells in a brick-like offset pattern
  const rows = [[0, 5, 0], [5, 11, 3], [11, 16, 0]];
  for (const [y0, y1, off] of rows) {
    for (let x = -3; x < 16; x += 6) {
      const cx = x + off + 2;
      const cy = (y0 + y1) / 2;
      p.ellipse(cx, cy, 3, Math.max(1, Math.floor((y1 - y0) / 2) - 1), dark ? '#7d7278' : '#a89aa0');
      p.ellipse(cx - 1, cy - 1, 2, 1, dark ? '#8a7f85' : COBBLE_LT);
    }
  }
  for (let i = 0; i < 8; i++) p.set(Math.floor(rng() * 16), Math.floor(rng() * 16), SNOW_HI);
  p.rect(0, 0, 16, 1, '#a89aa0');
  return p;
}

function iceTile(rng, deep = false) {
  const p = new Pix(16, 16);
  p.rect(0, 0, 16, 16, deep ? '#87aacd' : '#a9c8e8');
  for (let i = 0; i < 10; i++) p.rect(Math.floor(rng() * 13), Math.floor(rng() * 16), 3, 1, deep ? '#9dbfdd' : '#c3daf2');
  // crack lines
  p.line(2, 3, 7, 7, '#8fb4d8');
  p.line(7, 7, 12, 6, '#8fb4d8');
  p.line(7, 7, 9, 12, '#8fb4d8');
  for (let i = 0; i < 4; i++) p.set(Math.floor(rng() * 16), Math.floor(rng() * 16), '#ffffff');
  return p;
}

function planks(dark) {
  const p = new Pix(16, 16);
  p.rect(0, 0, 16, 16, dark ? '#96683e' : '#8a5a34');
  for (let r = 0; r < 4; r++) {
    p.rect(0, r * 4, 16, 1, '#5f3c23');
    p.rect(0, r * 4 + 1, 16, 1, dark ? '#a87c4c' : '#b07a48');
    p.set(r % 2 ? 3 : 12, r * 4 + 2, '#6b4528');
  }
  p.rect(1, 0, 5, 1, SNOW_HI);
  p.rect(9, 8, 6, 1, SNOW_HI);
  return p;
}

function brickTile(rng, { snowCap = true, cracked = false, snowy = false, rune = false } = {}) {
  const p = cobbleTile(rng);
  // mortar joints over the cobble base
  p.line(0, 5, 15, 5, INK);
  p.line(0, 10, 15, 10, INK);
  p.line(8, 0, 8, 5, INK);
  p.line(4, 5, 4, 10, INK);
  p.line(12, 5, 12, 10, INK);
  p.line(8, 10, 8, 15, INK);
  if (snowCap) p.rect(0, 0, 16, 2, SNOW_HI);
  if (snowy) for (let i = 0; i < 10; i++) p.set(Math.floor(rng() * 16), Math.floor(rng() * 16), SNOW_HI);
  if (cracked) { p.line(7, 3, 9, 7, INK); p.line(9, 7, 7, 10, INK); p.line(7, 10, 10, 14, INK); }
  if (rune) {
    p.rect(6, 4, 4, 1, '#6d5b32'); p.rect(7, 5, 2, 4, '#6d5b32'); p.rect(6, 9, 4, 1, '#6d5b32');
    p.set(8, 7, '#ffcf6a'); p.set(7, 9, '#ffb347');
  }
  return p;
}

export function makeCityTileset() {
  const p = new Pix(256, 48);
  const rng = mulberry32(20260214);
  const place = (idx, tile) => p.copyFrom(tile, (idx % 16) * 16, Math.floor(idx / 16) * 16);

  // snow family
  place(T.GRASS, snowTile(rng));
  const f1 = snowTile(rng); flowerDots(f1, rng, '#f4ead2', 5); place(T.GRASS_FLOWERS, f1);
  const f2 = snowTile(rng); flowerDots(f2, rng, '#f7d96d', 6); place(T.GRASS_DAISIES, f2);
  const tuft = snowTile(rng);
  for (let i = 0; i < 6; i++) { const x = 1 + Math.floor(rng() * 14); tuft.line(x, 15, x + (i % 2 ? 1 : -1), 15 - (3 + Math.floor(rng() * 4)), SNOW_LO); }
  place(T.GRASS_TUFT, tuft);
  place(T.GRASS_DARK, snowTile(rng, '#ccdaf5'));
  const pk = snowTile(rng); flowerDots(pk, rng, '#eaa3b8', 5); place(T.GRASS_PINK, pk);
  const gs = snowTile(rng);
  gs.ellipse(9, 10, 4, 3, '#6f6b7a'); gs.ellipse(9, 9, 3, 2, COBBLE); gs.set(8, 8, SNOW_HI);
  place(T.GRASS_STONE, gs);
  const cl = snowTile(rng);
  for (let i = 0; i < 8; i++) { const x = 2 + Math.floor(rng() * 12), y = 2 + Math.floor(rng() * 12); cl.set(x, y, SNOW_LO); cl.set(x - 1, y + 1, '#a9c2e8'); cl.set(x + 1, y + 1, '#a9c2e8'); }
  place(T.CLOVER, cl);
  const mu = snowTile(rng);
  mu.rect(7, 11, 3, 3, '#e8d6ae'); mu.ellipse(8, 10, 4, 2, INK); mu.ellipse(8, 9, 3, 2, '#c85d4b'); mu.set(7, 8, SNOW_HI);
  place(T.MUSHROOM, mu);
  const sun = snowTile(rng, '#e8eefc');
  for (let i = 0; i < 10; i++) sun.set(Math.floor(rng() * 16), Math.floor(rng() * 16), rng() > 0.5 ? '#fff3cf' : '#ffffff');
  place(T.GRASS_SUN, sun);
  const fo = snowTile(rng, '#bccfe9');
  for (let i = 0; i < 16; i++) fo.set(Math.floor(rng() * 16), Math.floor(rng() * 16), rng() > 0.5 ? '#a9c0e2' : '#d7e5fa');
  place(T.FOREST_FLOOR, fo);
  const rt = snowTile(rng);
  rt.ellipse(8, 10, 6, 3, '#6b4a2c'); rt.ellipse(8, 9, 4, 2, '#8a5f38'); rt.line(2, 12, 5, 9, '#5f3c23'); rt.line(13, 12, 10, 9, '#5f3c23');
  place(T.ROOTS, rt);
  const tg = snowTile(rng);
  for (let i = 0; i < 7; i++) { const x = 2 + Math.floor(rng() * 12); const h = 4 + Math.floor(rng() * 6); tg.line(x, 15, x + (i % 2 ? 1 : -1), 15 - h, '#87a8cc'); tg.set(x + 1, 14 - h, SNOW_HI); }
  place(T.TALL_GRASS, tg);

  // cobble paths
  place(T.PATH, cobbleTile(rng));
  const peb = cobbleTile(rng);
  for (let i = 0; i < 6; i++) { const x = 1 + Math.floor(rng() * 13), y = 1 + Math.floor(rng() * 13); peb.rect(x, y, 2, 2, COBBLE_DK); peb.set(x, y, COBBLE_LT); }
  place(T.PATH_PEBBLE, peb);
  place(T.PATH_DARK, cobbleTile(rng, true));
  const lf = cobbleTile(rng);
  for (let i = 0; i < 10; i++) lf.rect(Math.floor(rng() * 14), Math.floor(rng() * 16), 2, 1, ['#8a7f66', '#776f5e', '#9a917e'][Math.floor(rng() * 3)]);
  place(T.PATH_LEAF, lf);
  const dr = cobbleTile(rng);
  for (let i = 0; i < 14; i++) { const x = rng() < 0.5 ? Math.floor(rng() * 4) : 12 + Math.floor(rng() * 4); dr.set(x, Math.floor(rng() * 16), SNOW_HI); }
  place(T.PATH_MOSS, dr);
  const clr = cobbleTile(rng);
  for (let i = 0; i < 10; i++) clr.rect(Math.floor(rng() * 14), Math.floor(rng() * 16), 2, 1, ['#a8b8d4', '#c3d4ee'][Math.floor(rng() * 2)]);
  place(T.CLEARING, clr);

  // ice
  place(T.WATER, iceTile(rng));
  place(T.WATER_DEEP, iceTile(rng, true));
  const foam = iceTile(rng);
  foam.rect(1, 3, 4, 1, SNOW_HI); foam.rect(9, 11, 5, 1, SNOW_HI); foam.rect(5, 13, 3, 1, SNOW_HI);
  place(T.WATER_FOAM, foam);
  const rd = iceTile(rng);
  for (let i = 0; i < 4; i++) { const x = 3 + i * 3; rd.line(x, 15, x + (i % 2 ? 1 : -1), 4, '#8aa3c8'); rd.rect(x, 3, 2, 3, '#7d6a3d'); rd.set(x, 2, '#a08a52'); }
  place(T.REEDS, rd);
  const ly = iceTile(rng);
  ly.ellipse(8, 9, 6, 3, '#3f7f4c'); ly.ellipse(8, 9, 5, 2, '#5a9c5e'); ly.set(11, 6, '#eaa3b8'); ly.set(5, 7, SNOW_HI);
  place(T.WATER_LILY, ly);

  // wood & stonework
  place(T.WOOD, planks(false));
  place(T.WOOD_DARK, planks(true));
  place(T.STONE, brickTile(rng));
  place(T.STONE_CRACK, brickTile(rng, { cracked: true }));
  place(T.STONE_MOSS, brickTile(rng, { snowy: true }));
  place(T.STONE_RUNE, brickTile(rng, { rune: true }));
  place(T.WALL, brickTile(rng));
  place(T.WALL_ALT, brickTile(rng, { snowCap: false }));

  const cliff = cobbleTile(rng, true);
  for (let y = 0; y < 16; y += 4) { cliff.rect(0, y, 16, 1, '#9aa0ae'); cliff.rect(0, y + 2, 16, 1, '#565a66'); }
  cliff.rect(0, 13, 16, 3, '#454a56'); cliff.rect(0, 0, 16, 1, SNOW_HI);
  place(T.CLIFF, cliff);

  const abyss = new Pix(16, 16);
  abyss.rect(0, 0, 16, 16, '#2b3040');
  for (let i = 0; i < 14; i++) abyss.set(Math.floor(rng() * 16), Math.floor(rng() * 16), rng() > 0.5 ? '#39405a' : '#1d2130');
  place(T.ABYSS, abyss);
  const speck = new Pix(16, 16);
  speck.rect(0, 0, 16, 16, '#2b3040');
  for (let i = 0; i < 16; i++) speck.set(Math.floor(rng() * 16), Math.floor(rng() * 16), ['#39405a', '#5a6d94', '#46385c'][Math.floor(rng() * 3)]);
  place(T.ABYSS_SPECK, speck);

  return p;
}
