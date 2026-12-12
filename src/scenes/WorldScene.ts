import Phaser from 'phaser';
import { CITY_H, CITY_W, PLAZA_NPCS, SIGNS, WALKERS, WALKER_ROUTES, BUILDINGS, BuildingSpec } from '../game/cityData';
import { LivingScene } from './LivingScene';
import { events, EV, gameState } from '../game/state';
import { FONT_BODY } from '../game/constants';
import { sfx } from '../game/audio';

interface Walker {
  id: string; name: string; sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Image;
  route: { x: number; y: number }[]; idx: number; dir: 1 | -1; speed: number;
  pauseUntil: number; lines: string[]; talkCount: number; facing: string;
}

const CLOSED_LINES: Record<string, string> = {
  closed1: 'Una casa con las ventanas a oscuras y nieve acumulada en el alféizar. Huele a leña apagada.',
  closed2: 'Un taller cerrado. A través del cristal solo se ven herramientas dormidas bajo un paño.',
  closed3: 'Una casa discreta tras la farola. Alguien ha barrido la nieve de la entrada esta misma mañana.',
  closed4: 'La pensión de la avenida. El cartel está torcido y la puerta, bien cerrada.',
  closed5: 'Una vivienda tranquila del barrio sur. Se oye una radio lejana tras la puerta.',
  closed6: 'Un almacén con sacos y barriles fuera. Mejor no tocar nada: los almacenes tienen dueño y memoria.',
};

export class WorldScene extends LivingScene {
  private walkers: Walker[] = [];
  private seenZones = new Set<string>();
  private currentZone = '';
  private spawn = { x: 176, y: 282 };
  private blockers!: Phaser.Physics.Arcade.StaticGroup;

  constructor() { super('WorldScene'); }

  init(data: { returnX?: number; returnY?: number }) {
    if (data.returnX !== undefined && data.returnY !== undefined) this.spawn = { x: data.returnX, y: data.returnY };
    else this.spawn = { x: 176, y: 282 };
  }

  create() {
    this.interactables = [];
    this.walkers = [];
    this.seenZones.clear();
    this.currentZone = '';
    this.npcBlockers = this.physics.add.staticGroup();
    this.blockers = this.physics.add.staticGroup();

    this.createGround();
    this.createBuildings();
    this.createPlaza();
    this.createLampsAndTrees();
    this.createProps();
    this.createPlayer(this.spawn.x, this.spawn.y);
    this.physics.add.collider(this.player, this.blockers);
    this.physics.add.collider(this.player, this.npcBlockers);
    this.createWalkers();
    this.createPlazaNpcs();
    this.createSignsInteractables();
    this.createSnowfall();
    this.createPrompt();
    this.setupInput();
    this.ensureUI();

    this.physics.world.setBounds(0, 0, CITY_W, CITY_H);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, CITY_W, CITY_H);
    cam.setBackgroundColor('#aebfd2');
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.setDeadzone(48, 34);
    cam.fadeIn(450, 10, 16, 24);
    this.time.delayedCall(120, () => { events.emit(EV.hud); this.checkZone(true); });
  }

  private tileRect(key: string, x: number, y: number, w: number, h: number, depth: number, offX = 0, offY = 0) {
    const t = this.add.tileSprite(x, y, w, h, key).setOrigin(0, 0).setDepth(depth);
    const s = key === 'cobble-ground' ? 0.35 : 0.55;
    t.tileScaleX = s; t.tileScaleY = s;
    t.tilePositionX = offX; t.tilePositionY = offY;
    return t;
  }

  private createGround() {
    this.tileRect('snow-ground', 0, 0, CITY_W, CITY_H, -100, 40, 90);
    // Snow-light patches (gardens / backyards)
    const patches: [number, number, number, number][] = [
      [0, 320, CITY_W, 180], [0, 640, CITY_W, 220], [0, 960, CITY_W, 240],
      [0, 0, CITY_W, 150],
    ];
    patches.forEach(([x, y, w, h], i) => this.tileRect('snowlight-ground', x, y, w, h, -98, i * 70, i * 40));
    // Cobble streets
    const streets: [number, number, number, number][] = [
      [0, 256, CITY_W, 32], [0, 576, CITY_W, 32], [0, 896, CITY_W, 32],
      [320, 0, 32, CITY_H], [784, 0, 32, CITY_H], [1248, 0, 32, CITY_H],
    ];
    streets.forEach(([x, y, w, h], i) => this.tileRect('cobble-ground', x, y, w, h, -96, i * 53, i * 31));
    // Plaza
    this.tileRect('cobble-ground', 688, 496, 224, 176, -95, 130, 210);
    // Sidewalk strips along main avenue
    this.tileRect('snowlight-ground', 0, 568, CITY_W, 8, -94);
    this.tileRect('snowlight-ground', 0, 608, CITY_W, 8, -94);
    // Park path south
    this.tileRect('cobble-ground', 360, 1040, 880, 20, -94, 20, 60);
    this.tileRect('cobble-ground', 790, 960, 20, 160, -94, 90, 10);
  }

  private createBuildings() {
    for (const b of BUILDINGS) {
      this.add.image(b.x, b.y - 2, 'shadow').setScale(b.w / 22, 0.7).setAlpha(0.5).setDepth(b.y - 1);
      const img = this.add.image(b.x, b.y, `building-${b.variant}`).setOrigin(0.5, 1).setDisplaySize(b.w, b.h).setDepth(b.y);
      // name sign under the roof line
      const sign = this.add.text(b.x, b.y - b.h + 30, b.enterable ? b.name : 'Casa cerrada', {
        fontFamily: FONT_BODY, fontSize: '15px', color: '#eef6ff', backgroundColor: '#151d27', padding: { x: 6, y: 3 },
      }).setOrigin(0.5, 0).setDepth(b.y + 2);
      sign.setScale(Math.min(1, (b.w - 14) / Math.max(60, sign.width)));
      // collision for the whole facade footprint
      this.addBlocker(b.x, b.y - b.h / 2, b.w - 10, b.h - 8, this.blockers);
      // chimney smoke
      if (b.id !== 'closed4') this.addChimneySmoke(b.x + b.w * 0.21, b.y - b.h + b.h * 0.14);
      const doorX = b.x, doorY = b.y + 14;
      if (b.enterable) {
        this.addInteractable({
          id: `door-${b.id}`, x: doorX, y: doorY, radius: 36, prompt: `Entrar: ${b.name}`,
          action: () => this.enterBuilding(b),
        });
      } else {
        this.addInteractable({
          id: `closed-${b.id}`, x: doorX, y: doorY, radius: 34, prompt: 'Mirar la puerta',
          action: () => {
            sfx.blip();
            this.dialogue([{ speaker: b.name, text: CLOSED_LINES[b.id] ?? 'Puerta cerrada. La nieve ni se ha molestado en derretirse en el pomo.' }]);
          },
        });
      }
      void img;
    }
  }

  private addChimneySmoke(x: number, y: number) {
    this.add.particles(x, y, 'smoke', {
      speedY: { min: -22, max: -12 }, speedX: { min: -4, max: 6 },
      lifespan: { min: 1400, max: 2600 }, scale: { start: 0.7, end: 2.2 },
      alpha: { start: 0.55, end: 0 }, frequency: 650, quantity: 1,
    }).setDepth(y + 400);
  }

  private createPlaza() {
    // Fountain
    const f = this.add.image(800, 588, 'fountain').setOrigin(0.5, 0.82).setScale(1.25).setDepth(589);
    this.addBlocker(800, 592, 118, 26, this.blockers);
    this.add.particles(800, 548, 'snowflake', {
      speedY: { min: 18, max: 42 }, speedX: { min: -14, max: 14 },
      lifespan: { min: 350, max: 650 }, scale: { start: 0.5, end: 0.2 },
      alpha: { start: 0.8, end: 0 }, tint: 0x9fd4f2, frequency: 70, quantity: 1,
    }).setDepth(600);
    this.tweens.add({ targets: f, scaleY: 1.27, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // Market stalls
    const stalls: [number, number, number][] = [[724, 538, 0], [876, 538, 1], [800, 660, 2]];
    for (const [x, y] of stalls) {
      this.add.image(x, y, 'stall').setOrigin(0.5, 1).setScale(1.35).setDepth(y);
      this.addBlocker(x, y - 16, 84, 16, this.blockers);
      this.add.image(x - 52, y + 2, 'crate').setOrigin(0.5, 1).setDisplaySize(22, 22).setDepth(y);
      this.add.image(x + 52, y + 2, 'sack').setOrigin(0.5, 1).setDisplaySize(20, 20).setDepth(y);
    }
    // Benches around the fountain square
    for (const [x, y] of [[728, 660], [872, 660], [728, 512], [872, 512]]) {
      this.add.image(x, y, 'bench').setOrigin(0.5, 1).setDisplaySize(46, 24).setDepth(y);
      this.addBlocker(x, y - 5, 42, 8, this.blockers);
    }
    // Fountain examine
    this.addInteractable({
      id: 'fountain', x: 800, y: 616, radius: 44, prompt: 'Mirar la fuente',
      action: () => this.dialogue([
        { speaker: 'Fuente de la Plaza', text: 'El agua sale helada y, sin embargo, no se congela. La plaza entera suena a lluvia suave.' },
        { speaker: null, text: 'Alguien ha dejado una moneda en el borde. La dejas donde está: las plazas también tienen suerte.' },
      ]),
    });
  }

  private lampAt(x: number, y: number) {
    this.add.image(x, y, 'lamp').setOrigin(0.5, 1).setDisplaySize(13, 48).setDepth(y);
    this.addBlocker(x, y - 3, 8, 6, this.blockers);
    const glow = this.add.image(x, y - 40, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(0.62).setAlpha(0.3).setDepth(y - 1);
    this.tweens.add({ targets: glow, alpha: 0.22 + Math.random() * 0.12, duration: 1100 + Math.random() * 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  private pineAt(x: number, y: number, s = 1) {
    this.add.image(x - 4, y - 2, 'shadow').setScale(1.4 * s, 0.5).setAlpha(0.4).setDepth(y - 1);
    this.add.image(x, y, 'pine').setOrigin(0.5, 1).setDisplaySize(38 * s, 57 * s).setDepth(y);
    this.addBlocker(x, y - 4, 10 * s, 7, this.blockers);
  }

  private createLampsAndTrees() {
    // Street lamps along the avenues (gaps avoid building doors)
    for (let x = 96; x < CITY_W; x += 160) {
      this.lampAt(x, 252); this.lampAt(x + 80, 296);
      this.lampAt(x, 572); this.lampAt(x + 80, 616);
      this.lampAt(x, 892); this.lampAt(x + 80, 936);
    }
    for (let y = 120; y < CITY_H; y += 176) {
      this.lampAt(316, y); this.lampAt(780, y + 88); this.lampAt(1244, y);
    }
    // Perimeter pines
    for (let x = 24; x < CITY_W; x += 56) { this.pineAt(x, 44, 1.15); this.pineAt(x + 28, CITY_H - 28, 1.1); }
    for (let y = 90; y < CITY_H - 40; y += 62) { this.pineAt(28, y, 1.05); this.pineAt(CITY_W - 28, y + 26, 1.12); }
    // Park clusters + backyard trees (hand-placed, avoiding streets/buildings)
    const trees: [number, number][] = [
      [140, 1060], [260, 1100], [420, 1080], [560, 1120], [700, 1060], [960, 1090], [1080, 1050], [1260, 1110], [1500, 1060],
      [120, 380], [240, 440], [440, 400], [600, 470], [1000, 400], [1180, 460], [1360, 380], [1520, 450],
      [120, 700], [260, 760], [440, 720], [600, 790], [1000, 720], [1180, 780], [1360, 700], [1520, 760],
      [120, 80], [300, 70], [500, 90], [980, 80], [1180, 70], [1400, 90],
    ];
    trees.forEach(([x, y], i) => this.pineAt(x, y, 0.95 + ((i * 37) % 5) * 0.07));
  }

  private createProps() {
    // Shop-front crates / sacks / barrels
    for (const b of BUILDINGS) {
      if (!b.enterable) continue;
      const side = b.w / 2 + 16;
      this.add.image(b.x - side, b.y + 2, 'crate').setOrigin(0.5, 1).setDisplaySize(22, 22).setDepth(b.y);
      this.addBlocker(b.x - side, b.y - 4, 18, 8, this.blockers);
      if (b.id === 'bakery' || b.id === 'store') {
        this.add.image(b.x + side, b.y + 2, 'barrel').setOrigin(0.5, 1).setDisplaySize(20, 30).setDepth(b.y);
        this.addBlocker(b.x + side, b.y - 6, 16, 9, this.blockers);
      }
      if (b.id === 'tavern') {
        this.add.image(b.x + side, b.y + 2, 'sack').setOrigin(0.5, 1).setDisplaySize(20, 20).setDepth(b.y);
        this.addBlocker(b.x + side, b.y - 4, 16, 8, this.blockers);
      }
    }
    // Stone walls edging the south park + garden fences between rows
    const wallRun = (x0: number, x1: number, y: number) => {
      for (let x = x0; x <= x1; x += 46) {
        this.add.image(x, y, 'stonewall').setOrigin(0.5, 1).setDisplaySize(47, 23).setDepth(y);
        this.addBlocker(x, y - 5, 44, 10, this.blockers);
      }
    };
    wallRun(120, 430, 1000); wallRun(760, 1060, 1000);
    wallRun(120, 260, 470); wallRun(1340, 1480, 470);
    // Benches in the park
    for (const [x, y] of [[520, 1078], [800, 1128], [1080, 1078], [200, 380], [1400, 380]]) {
      this.add.image(x, y, 'bench').setOrigin(0.5, 1).setDisplaySize(46, 24).setDepth(y);
      this.addBlocker(x, y - 5, 42, 8, this.blockers);
    }
    // Mine entrance (decor, park south-east)
    this.add.image(1410, 1046, 'mine').setOrigin(0.5, 1).setDisplaySize(92, 74).setDepth(1046);
    this.addBlocker(1410, 1036, 74, 18, this.blockers);
    this.addInteractable({
      id: 'mine', x: 1410, y: 1062, radius: 42, prompt: 'Mirar la entrada de la mina',
      action: () => this.dialogue([
        { speaker: 'Entrada de la mina', text: 'Una bocamina vieja, sellada con nieve y tablas cruzadas. De dentro sale un aire frío que huele a hierro.' },
        { speaker: null, text: 'El cartel dice “CLAUSURADA”. Por ahora, mejor hacerle caso al cartel.' },
      ]),
    });
  }

  private createSignsInteractables() {
    for (const s of SIGNS) {
      const post = this.add.rectangle(s.x, s.y - 12, 5, 24, 0x6e4a33).setDepth(s.y);
      const board = this.add.rectangle(s.x, s.y - 26, 34, 16, 0x8a6242).setStrokeStyle(1, 0x54402a).setDepth(s.y);
      void post; void board;
      this.addInteractable({
        id: s.id, x: s.x, y: s.y, radius: 34, prompt: `Leer: ${s.name}`,
        action: () => { sfx.blip(); this.dialogue([{ speaker: s.name, text: s.text }]); },
      });
    }
    // Plaza lamps sign text at fountain handled in createPlaza
  }

  private createWalkers() {
    for (const spec of WALKERS) {
      const route = WALKER_ROUTES[spec.route];
      const startIdx = spec.startAt ?? 0;
      const p0 = route.points[startIdx % route.points.length];
      // offset along the route so they don't all start at a corner
      const frac = (spec.id.charCodeAt(1) % 5) * 0.17;
      const p1 = route.points[(startIdx + 1) % route.points.length];
      const sx = p0.x + (p1.x - p0.x) * frac;
      const sy = p0.y + (p1.y - p0.y) * frac;
      const scale = (spec.scale ?? 1) * 1.5;
      const sprite = this.add.sprite(sx, sy, 'bandit', 1).setOrigin(0.5, 1).setScale(scale).setDepth(sy);
      if (spec.tint !== undefined) sprite.setTint(spec.tint);
      const shadow = this.add.image(sx, sy - 2, 'shadow').setScale(scale * 0.8).setDepth(sy - 1);
      const walker: Walker = {
        id: spec.id, name: spec.name, sprite, shadow, route: route.points,
        idx: (startIdx + 1) % route.points.length, dir: 1, speed: spec.speed ?? 36,
        pauseUntil: 0, lines: spec.lines, talkCount: 0, facing: 'down',
      };
      this.walkers.push(walker);
      this.addInteractable({
        id: `walker-${spec.id}`, x: sx, y: sy, radius: 38, prompt: `Hablar con ${spec.name.split(',')[0]}`,
        getPos: () => ({ x: walker.sprite.x, y: walker.sprite.y }),
        action: () => {
          const line = walker.lines[walker.talkCount % walker.lines.length];
          walker.talkCount++;
          gameState.talkCounts[spec.id] = walker.talkCount;
          gameState.talked.add(spec.id);
          this.dialogue([{ speaker: spec.name, text: line }]);
          events.emit(EV.hud);
        },
      });
    }
  }

  private createPlazaNpcs() {
    for (const spec of PLAZA_NPCS) {
      this.makeNpc(spec);
      this.addInteractable({
        id: `npc-${spec.id}`, x: spec.x, y: spec.y, radius: 42, prompt: `Hablar con ${spec.name.split(',')[0]}`,
        action: () => this.talkTo(spec),
      });
    }
  }

  private createSnowfall() {
    const snow = this.add.particles(0, -12, 'snowflake', {
      x: { min: 0, max: 480 }, speedY: { min: 22, max: 58 }, speedX: { min: -16, max: 16 },
      lifespan: { min: 3800, max: 7000 }, scale: { start: 0.7, end: 0.35 }, alpha: { start: 0.95, end: 0.4 },
      frequency: 85, quantity: 1,
    }).setDepth(4500).setScrollFactor(0);
    void snow;
    const big = this.add.particles(0, -12, 'snowflake', {
      x: { min: 0, max: 480 }, speedY: { min: 14, max: 30 }, speedX: { min: -10, max: 10 },
      lifespan: { min: 6000, max: 10000 }, scale: { start: 1.6, end: 0.9 }, alpha: { start: 0.7, end: 0.25 },
      frequency: 420, quantity: 1,
    }).setDepth(4400).setScrollFactor(0).setAlpha(0.8);
    void big;
  }

  private enterBuilding(b: BuildingSpec) {
    sfx.open();
    gameState.visited.add(b.id);
    events.emit(EV.hud);
    const cam = this.cameras.main;
    cam.fadeOut(280, 10, 16, 24);
    this.time.delayedCall(300, () => {
      this.scene.start('InteriorScene', { buildingId: b.id, returnX: b.x, returnY: b.y + 30 });
    });
  }

  private checkZone(force = false) {
    const x = this.player.x, y = this.player.y;
    let zone = { name: 'Barrio del Sur', subtitle: 'Casas bajas, jardines y el parque de la mina', key: 'sur' };
    if (y < 300) zone = { name: 'Calle Alta', subtitle: 'La panadería huele desde aquí', key: 'norte' };
    else if (x > 688 && x < 912 && y > 496 && y < 672) zone = { name: 'Plaza Mayor', subtitle: 'Fuente, mercado y farolas', key: 'plaza' };
    else if (y > 500 && y < 670) zone = { name: 'Avenida Mayor', subtitle: 'De la taberna al ayuntamiento', key: 'avenida' };
    else if (y > 960) zone = { name: 'Parque de la Mina', subtitle: 'Pinos, bancos y nieve hasta las rodillas', key: 'parque' };
    if (force || zone.key !== this.currentZone) {
      this.currentZone = zone.key;
      events.emit(EV.zone, { name: zone.name, subtitle: zone.subtitle });
    }
  }

  update(time: number) {
    const ui = this.ui;
    const blocked = this.updateCommon();
    if (!blocked) {
      this.updateWalkers(time, blocked);
      this.checkZone();
    } else {
      // keep walkers frozen while reading / talking (they resume after)
      for (const w of this.walkers) { w.sprite.setDepth(w.sprite.y); }
    }
    void ui;
  }

  private updateWalkers(time: number, blocked: boolean) {
    if (blocked) return;
    for (const w of this.walkers) {
      const s = w.sprite;
      if (time < w.pauseUntil) {
        s.anims.stop();
        const start = w.facing === 'down' ? 0 : w.facing === 'right' ? 4 : w.facing === 'up' ? 8 : 12;
        s.setFrame(start + 1);
        s.setDepth(s.y); w.shadow.setPosition(s.x, s.y - 2).setDepth(s.y - 1);
        continue;
      }
      const target = w.route[w.idx];
      const dx = target.x - s.x, dy = target.y - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 5) {
        w.pauseUntil = time + 400 + Math.random() * 2400;
        if (w.route.length === 2) { w.idx = w.idx === 0 ? 1 : 0; }
        else { w.idx = (w.idx + 1) % w.route.length; }
        continue;
      }
      const vx = (dx / dist) * w.speed, vy = (dy / dist) * w.speed;
      s.x += vx * 0.016; s.y += vy * 0.016;
      const dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
      w.facing = dir;
      const key = `citizen-walk-${dir}`;
      if (s.anims.currentAnim?.key !== key) s.play(key);
      s.setDepth(s.y);
      w.shadow.setPosition(s.x, s.y - 2).setDepth(s.y - 1);
    }
  }
}
