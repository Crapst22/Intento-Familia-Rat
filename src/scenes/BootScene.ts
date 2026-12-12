import Phaser from 'phaser';
import { FONT_BODY } from '../game/constants';

const IMAGES: [string, string][] = [
  ['hero', 'demo/hero.png'],
  ['bandit', 'demo/bandit.png'],
  ['portrait-hero', 'demo/portrait-hero.png'],
  ['pine', 'demo/pine.png'],
  ['lamp', 'demo/lamp.png'],
  ['bench', 'demo/bench.png'],
  ['crate', 'demo/crate.png'],
  ['sack', 'demo/sack.png'],
  ['barrel', 'demo/barrel.png'],
  ['stonewall', 'demo/stonewall.png'],
  ['mine', 'demo/mine.png'],
  ['snow-ground', 'demo/snow.png'],
  ['snowlight-ground', 'demo/snowlight.png'],
  ['cobble-ground', 'demo/cobble.png'],
];

export class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  preload() {
    this.add.text(240, 118, 'Abriendo las calles de Villaescarcha…', {
      fontFamily: FONT_BODY, fontSize: '18px', color: '#eef6ff',
    }).setOrigin(0.5);
    const frame = this.add.rectangle(138, 142, 204, 12, 0x27313e).setStrokeStyle(2, 0x8fa3b8);
    const bar = this.add.rectangle(140, 142, 0, 8, 0xffc26a).setOrigin(0, 0.5);
    frame.setDepth(1);
    this.load.on('progress', (v: number) => { bar.width = 200 * v; });
    this.load.on('loaderror', (f: Phaser.Loader.File) => console.error('Asset no cargado', f.key, f.src));
    for (const [k, f] of IMAGES) {
      if (k === 'hero' || k === 'bandit') continue;
      this.load.image(k, `assets/${f}`);
    }
    this.load.image('intro-window', 'assets/intro-window.jpg');
    this.load.image('bedroom-bg', 'assets/bedroom-bg.jpg');
    this.load.image('kitchen-bg', 'assets/kitchen-bg.jpg');
    this.load.image('kitchen-table', 'assets/kitchen-table.png');
    this.load.image('uniform-item', 'assets/uniform-item.png');
    this.load.image('portrait-pyjama', 'assets/demo/portrait-pyjama.png');
    for (const n of [1, 2, 3]) this.load.image(`bed-${n}`, `assets/beds/bed-${n}.png`);
    this.load.spritesheet('hero', 'assets/demo/hero.png', { frameWidth: 16, frameHeight: 24 });
    this.load.spritesheet('hero-pyjama', 'assets/demo/hero-pyjama.png', { frameWidth: 16, frameHeight: 24 });
    this.load.spritesheet('bandit', 'assets/demo/bandit.png', { frameWidth: 16, frameHeight: 24 });
  }

  create() {
    this.makeAnimations();
    this.makeBuildingTextures();
    this.makePropTextures();
    // Title + opening cinematic first; IntroScene hands over to the house
    // (InteriorScene mode 'start') once the hero wakes.
    this.scene.start('IntroScene');
  }

  private makeAnimations() {
    const rows = { down: 0, right: 4, up: 8, left: 12 } as const;
    (Object.keys(rows) as (keyof typeof rows)[]).forEach((dir) => {
      const s = rows[dir];
      this.anims.create({ key: `walk-${dir}`, frames: this.anims.generateFrameNumbers('hero', { start: s, end: s + 3 }), frameRate: 8, repeat: -1 });
      this.anims.create({ key: `pyjama-walk-${dir}`, frames: this.anims.generateFrameNumbers('hero-pyjama', { start: s, end: s + 3 }), frameRate: 8, repeat: -1 });
      this.anims.create({ key: `citizen-walk-${dir}`, frames: this.anims.generateFrameNumbers('bandit', { start: s, end: s + 3 }), frameRate: 7, repeat: -1 });
    });
  }

  private makeBuildingTextures() {
    const palettes = [
      { wall: 0xdcc9a8, wallDark: 0xbfae8c, roof: 0x8a5240, trim: 0x6e4a33, door: 0x5a3d28 },
      { wall: 0xa8adb2, wallDark: 0x858b91, roof: 0x55636f, trim: 0x4c463f, door: 0x4a3826 },
      { wall: 0xc4a173, wallDark: 0xa07d52, roof: 0x6e4f36, trim: 0x54402a, door: 0x503a24 },
    ];
    palettes.forEach((p, variant) => {
      const W = 160, H = 144;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      // body
      g.fillStyle(0x000000, 0.25); g.fillRect(6, H - 26, W - 12, 10);
      g.fillStyle(p.wall, 1); g.fillRect(18, 52, W - 36, H - 58);
      g.fillStyle(p.wallDark, 1); g.fillRect(18, H - 14, W - 36, 8);
      // timber lines / stone joints
      g.lineStyle(2, p.trim, 0.35);
      for (let y = 70; y < H - 10; y += 18) { g.lineBetween(18, y, W - 18, y); }
      if (variant === 1) { for (let x = 34; x < W - 18; x += 24) g.lineBetween(x, 52, x, H - 6); }
      // roof (snowy)
      g.fillStyle(p.roof, 1);
      g.fillPoints([{ x: 6, y: 56 }, { x: W / 2, y: 8 }, { x: W - 6, y: 56 }], true);
      g.fillStyle(0xf4f9ff, 1);
      g.fillPoints([{ x: 6, y: 56 }, { x: W / 2, y: 8 }, { x: W - 6, y: 56 }, { x: W - 22, y: 56 }, { x: W / 2, y: 24 }, { x: 22, y: 56 }], true);
      g.fillStyle(0xe2eefb, 1); g.fillRect(W / 2 - 30, 10, 60, 7);
      // chimney
      g.fillStyle(0x8b8f94, 1); g.fillRect(W - 46, 18, 14, 26);
      g.fillStyle(0xf4f9ff, 1); g.fillRect(W - 48, 16, 18, 6);
      // windows (warm / dark)
      const win = (x: number, y: number, lit: boolean) => {
        g.fillStyle(p.trim, 1); g.fillRect(x - 2, y - 2, 18, 22);
        g.fillStyle(lit ? 0xffc95e : 0x33404d, 1); g.fillRect(x, y, 14, 18);
        g.lineStyle(2, p.trim, 1); g.lineBetween(x + 7, y, x + 7, y + 18); g.lineBetween(x, y + 9, x + 14, y + 9);
        g.fillStyle(0xf4f9ff, 0.9); g.fillRect(x - 2, y + 18, 18, 4);
      };
      win(30, 66, true); win(W - 44, 66, variant !== 1); win(30, 100, variant === 1); win(W - 44, 100, true);
      // door (center bottom)
      const dx = W / 2 - 11;
      g.fillStyle(p.trim, 1); g.fillRect(dx - 3, H - 38, 28, 38);
      g.fillStyle(p.door, 1); g.fillRect(dx, H - 35, 22, 35);
      g.fillStyle(0xffd98a, 1); g.fillCircle(dx + 17, H - 18, 2);
      g.fillStyle(0xb9c4cc, 1); g.fillRect(dx - 4, H - 4, 30, 5); // step
      g.generateTexture(`building-${variant}`, W, H);
      g.destroy();
    });
  }

  private makePropTextures() {
    const rec = (key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void) => {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      draw(g);
      g.generateTexture(key, w, h);
      g.destroy();
    };

    rec('glow', 96, 96, (g) => {
      for (let r = 48; r > 4; r -= 6) { g.fillStyle(0xffd9a0, 0.05); g.fillCircle(48, 48, r); }
      g.fillStyle(0xffe9bb, 0.12); g.fillCircle(48, 48, 18);
    });
    rec('shadow', 32, 12, (g) => { g.fillStyle(0x10161f, 0.35); g.fillEllipse(16, 6, 30, 10); });
    rec('snowflake', 6, 6, (g) => { g.fillStyle(0xffffff, 0.95); g.fillRect(2, 0, 2, 6); g.fillRect(0, 2, 6, 2); g.fillRect(1, 1, 4, 4); });
    rec('smoke', 16, 16, (g) => {
      g.fillStyle(0xcfd8e2, 0.35); g.fillCircle(8, 9, 6);
      g.fillStyle(0xe6edf4, 0.3); g.fillCircle(6, 6, 4);
    });
    rec('chest', 30, 24, (g) => {
      g.fillStyle(0x7a5230, 1); g.fillRect(2, 9, 26, 13);
      g.fillStyle(0x96693d, 1); g.fillRect(2, 4, 26, 8);
      g.fillStyle(0xf4f9ff, 1); g.fillRect(2, 2, 26, 3);
      g.fillStyle(0xffd98a, 1); g.fillRect(13, 8, 4, 8); g.fillRect(2, 11, 26, 2);
    });
    rec('chest-open', 30, 26, (g) => {
      g.fillStyle(0x7a5230, 1); g.fillRect(2, 13, 26, 10);
      g.fillStyle(0x5a3d28, 1); g.fillRect(4, 2, 22, 8);
      g.fillStyle(0xffd98a, 0.9); g.fillRect(7, 10, 16, 4);
      g.fillStyle(0xffe9bb, 1); g.fillCircle(15, 10, 3);
    });
    rec('fountain', 120, 76, (g) => {
      g.fillStyle(0x6d767e, 1); g.fillEllipse(60, 58, 112, 34);
      g.fillStyle(0x8b939c, 1); g.fillEllipse(60, 52, 112, 34);
      g.fillStyle(0x7fc4e8, 1); g.fillEllipse(60, 52, 92, 24);
      g.fillStyle(0xbfe3f7, 1); g.fillEllipse(60, 49, 92, 18);
      g.fillStyle(0x9aa2ab, 1); g.fillRect(54, 14, 12, 36);
      g.fillStyle(0x8b939c, 1); g.fillEllipse(60, 16, 44, 14);
      g.fillStyle(0x7fc4e8, 1); g.fillEllipse(60, 15, 34, 9);
      g.fillStyle(0xf4f9ff, 1); g.fillRect(38, 40, 44, 4);
      g.fillStyle(0xdff2ff, 0.9);
      g.fillRect(58, 22, 3, 18);
    });
    rec('stall', 80, 64, (g) => {
      g.fillStyle(0x6e4a33, 1); g.fillRect(8, 34, 64, 6); g.fillRect(12, 40, 5, 18); g.fillRect(63, 40, 5, 18);
      for (let i = 0; i < 8; i++) { g.fillStyle(i % 2 ? 0xf2e7d5 : 0xb8544a, 1); g.fillRect(4 + i * 9, 4, 9, 12); }
      g.fillStyle(0xf4f9ff, 1); g.fillRect(4, 2, 72, 4);
      g.fillStyle(0x6e4a33, 1); g.fillRect(6, 14, 4, 22); g.fillRect(70, 14, 4, 22);
      const cols = [0xffc95e, 0xe26a5a, 0x9bdcd4, 0xffd98a, 0xc9a0ff, 0x9ed08a];
      cols.forEach((c, i) => { g.fillStyle(c, 1); g.fillCircle(16 + i * 10, 31, 4); });
    });
    // interior furniture
    rec('table', 48, 28, (g) => {
      g.fillStyle(0x8a6242, 1); g.fillRect(2, 6, 44, 10);
      g.fillStyle(0xa97c50, 1); g.fillRect(2, 6, 44, 4);
      g.fillStyle(0x6e4a33, 1); g.fillRect(6, 16, 5, 10); g.fillRect(37, 16, 5, 10);
      g.fillStyle(0xf4f9ff, 0.9); g.fillRect(8, 8, 12, 2);
    });
    rec('bookshelf', 56, 44, (g) => {
      g.fillStyle(0x6e4a33, 1); g.fillRect(2, 2, 52, 40);
      const cols = [0xb8544a, 0x4a7ab8, 0x9ed08a, 0xe8b44a, 0x9a6ac8, 0xe07a4a, 0x5ab8a8];
      for (let row = 0; row < 3; row++) {
        let x = 6;
        while (x < 46) { const w = 5 + ((x * 7 + row * 13) % 4); g.fillStyle(cols[(x + row * 3) % cols.length], 1); g.fillRect(x, 8 + row * 13, w, 9); x += w + 2; }
      }
      g.fillStyle(0xf4f9ff, 1); g.fillRect(2, 0, 52, 3);
    });
    rec('counter', 64, 30, (g) => {
      g.fillStyle(0x7a5a3c, 1); g.fillRect(2, 6, 60, 20);
      g.fillStyle(0xa97c50, 1); g.fillRect(0, 3, 64, 7);
      g.fillStyle(0x5a4230, 1); g.fillRect(6, 12, 52, 3); g.fillRect(6, 19, 52, 3);
    });
    rec('bed', 52, 30, (g) => {
      g.fillStyle(0x6e4a33, 1); g.fillRect(2, 10, 5, 18); g.fillRect(45, 6, 5, 22);
      g.fillStyle(0xf2e7d5, 1); g.fillRect(5, 14, 44, 10);
      g.fillStyle(0xb8544a, 1); g.fillRect(20, 14, 29, 10);
      g.fillStyle(0xffffff, 1); g.fillRect(8, 15, 13, 7);
      g.fillStyle(0xf4f9ff, 1); g.fillRect(2, 4, 48, 4);
    });
    rec('fireplace', 52, 52, (g) => {
      g.fillStyle(0x8b8f94, 1); g.fillRect(6, 6, 40, 44);
      g.fillStyle(0x6d7278, 1); g.fillRect(6, 6, 40, 5);
      g.fillStyle(0x2b2118, 1); g.fillRect(16, 26, 20, 22);
      g.fillStyle(0xff8a3c, 1); g.fillTriangle(21, 44, 26, 30, 31, 44);
      g.fillStyle(0xffd98a, 1); g.fillTriangle(23, 44, 26, 36, 29, 44);
      g.fillStyle(0xf4f9ff, 1); g.fillRect(4, 2, 44, 5);
    });
    rec('oven', 44, 44, (g) => {
      g.fillStyle(0x4c4a48, 1); g.fillRect(6, 6, 32, 36);
      g.fillStyle(0xff8a3c, 1); g.fillRect(15, 22, 14, 14);
      g.fillStyle(0xffd98a, 1); g.fillRect(19, 27, 6, 7);
      g.fillStyle(0xf4f9ff, 1); g.fillRect(4, 3, 36, 4);
    });
    rec('anvil', 32, 26, (g) => {
      g.fillStyle(0x7a5a3c, 1); g.fillRect(4, 16, 24, 8);
      g.fillStyle(0x9aa2ab, 1); g.fillRect(4, 8, 24, 8); g.fillRect(22, 10, 8, 4);
      g.fillStyle(0xf4f9ff, 1); g.fillRect(4, 7, 24, 2);
    });
    // Placeholder family figures (simple pixel people; the real sprites
    // will replace these textures later — same keys, same sizes).
    rec('char-gary', 16, 24, (g) => {
      // Gary: short, messy spiky hair, teal pyjamas
      g.fillStyle(0x2b1d12, 1);
      g.fillTriangle(3, 5, 5, 0, 6, 5); g.fillTriangle(6, 5, 8, -1, 10, 5); g.fillTriangle(10, 5, 12, 0, 13, 5);
      g.fillStyle(0xf2c49b, 1); g.fillRect(4, 3, 8, 6); // head
      g.fillStyle(0x2b1d12, 1); g.fillRect(6, 6, 1, 2); g.fillRect(9, 6, 1, 2); // eyes
      g.fillStyle(0x3f8a7a, 1); g.fillRect(3, 9, 10, 8); // pyjama top
      g.fillStyle(0xf2c49b, 1); g.fillRect(1, 10, 2, 6); g.fillRect(13, 10, 2, 6); // arms
      g.fillStyle(0x2f6a5e, 1); g.fillRect(4, 17, 3, 5); g.fillRect(9, 17, 3, 5); // legs
      g.fillStyle(0xf2c49b, 1); g.fillRect(4, 22, 3, 2); g.fillRect(9, 22, 3, 2); // feet
    });
    rec('char-grimburg', 16, 26, (g) => {
      // Grimburg: tall, flat dark hair, serious brows, navy pyjamas
      g.fillStyle(0x191919, 1); g.fillRect(4, 1, 8, 3); // flat hair
      g.fillStyle(0xe8b98d, 1); g.fillRect(4, 4, 8, 6); // head
      g.fillStyle(0x191919, 1); g.fillRect(5, 6, 2, 1); g.fillRect(9, 6, 2, 1); // stern brows
      g.fillRect(6, 8, 1, 1); g.fillRect(9, 8, 1, 1); // eyes, one barely open
      g.fillStyle(0x33415e, 1); g.fillRect(3, 10, 10, 9); // pyjama top
      g.fillStyle(0x232c44, 1); g.fillRect(4, 14, 8, 2); // folded arms
      g.fillStyle(0x39496e, 1); g.fillRect(4, 19, 3, 5); g.fillRect(9, 19, 3, 5); // legs
      g.fillStyle(0x191919, 1); g.fillRect(4, 24, 3, 2); g.fillRect(9, 24, 3, 2); // shoes
    });
    rec('char-mother', 18, 28, (g) => {
      // Lucrecia: long brown hair, burgundy dress, cream apron
      g.fillStyle(0x4a2c17, 1); g.fillRect(3, 1, 12, 5); // hair top
      g.fillRect(3, 5, 3, 11); g.fillRect(12, 5, 3, 11); // hair down both sides
      g.fillStyle(0xf0c8a0, 1); g.fillRect(6, 4, 6, 6); // face
      g.fillStyle(0x2b1d12, 1); g.fillRect(7, 7, 1, 2); g.fillRect(10, 7, 1, 2); // eyes
      g.fillStyle(0x7a2e3d, 1); g.fillRect(4, 10, 10, 9); // dress bodice
      g.fillStyle(0xf0c8a0, 1); g.fillRect(2, 11, 2, 7); g.fillRect(14, 11, 2, 7); // arms
      g.fillStyle(0xeadfc6, 1); g.fillRect(7, 13, 4, 7); // apron
      g.fillStyle(0x66232f, 1); g.fillTriangle(3, 19, 15, 19, 16, 26); g.fillTriangle(3, 19, 2, 26, 15, 19); // skirt
      g.fillStyle(0x2b1d12, 1); g.fillRect(5, 26, 3, 2); g.fillRect(10, 26, 3, 2); // shoes
    });
    rec('plant', 20, 26, (g) => {
      g.fillStyle(0xb8544a, 1); g.fillRect(5, 16, 10, 8);
      g.fillStyle(0x5a9a5e, 1); g.fillCircle(10, 10, 7); g.fillCircle(5, 13, 4); g.fillCircle(15, 13, 4);
      g.fillStyle(0xf4f9ff, 1); g.fillCircle(8, 8, 2); g.fillCircle(13, 12, 2);
    });
  }
}
