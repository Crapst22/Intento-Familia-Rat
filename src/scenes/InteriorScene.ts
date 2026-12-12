import Phaser from 'phaser';
import { LivingScene } from './LivingScene';
import { buildingById, BuildingTemplate } from '../game/cityData';
import { events, EV, gameState } from '../game/state';
import { WAKE_ACT1, WAKE_ACT2, WAKE_ACT3, WAKE_ACT4, WAKE_ACT5 } from '../game/cityData';
import { sfx } from '../game/audio';

const RW = 512;
const RH = 320;

// Hero's bedroom (home): three beds against the back wall, bed 1 on the
// right (the hero's), then 2 and 3 to its left.
const BED_W = 66;
const BED_H = 96;
const BED_FOOT_Y = 192;
const HERO_BED_X = 402;
const BED_SPOTS: { key: string; x: number }[] = [
  { key: 'bed-3', x: 178 },
  { key: 'bed-2', x: 290 },
  { key: 'bed-1', x: HERO_BED_X },
];

interface InteriorInit {
  buildingId?: string;
  mode?: 'start' | 'enter';
  /** Home only: which room of the house ('bedroom' default, 'kitchen'). */
  room?: 'bedroom' | 'kitchen';
  returnX?: number;
  returnY?: number;
  spawnX?: number;
  spawnY?: number;
}

const KITCHEN_EXAMINES = [
  { id: 'oven', label: 'La encimera', text: 'La cocina de casa: el fregadero, las ollas colgadas y ese olor a cena de ayer que todavía queda.', x: 105, y: 108 },
  // (No table examine: picking up the uniform on it is the interaction there.)
  { id: 'window', label: 'La ventana', text: 'Desde la cocina se ve la nieve de esta mañana. Huele a chimenea y a calle mojada.', x: 285, y: 92 },
] as const;

export class InteriorScene extends LivingScene {
  private buildingId = 'home';
  private mode: 'start' | 'enter' = 'enter';
  private returnPos = { x: 176, y: 282 };
  private darkness?: Phaser.GameObjects.Rectangle;
  private lampGlow?: Phaser.GameObjects.Image;
  private sleepingHero?: Phaser.GameObjects.Image;
  private sleepingGary?: Phaser.GameObjects.Image;
  private sleepingGrimburg?: Phaser.GameObjects.Image;
  private garyImg?: Phaser.GameObjects.Image;
  private grimburgImg?: Phaser.GameObjects.Image;
  private motherImg?: Phaser.GameObjects.Image;
  private wakeBegun = false;
  private room: 'bedroom' | 'kitchen' = 'bedroom';
  private spawnPos?: { x: number; y: number };
  private transitioning = false;

  constructor() { super('InteriorScene'); }

  init(data: InteriorInit) {
    this.buildingId = data.buildingId ?? 'home';
    this.mode = data.mode ?? 'enter';
    this.transitioning = false;
    this.wakeBegun = false;
    this.spawnPos = data.spawnX !== undefined && data.spawnY !== undefined
      ? { x: data.spawnX, y: data.spawnY }
      : undefined;
    // Home from the street arrives in the kitchen; the bedroom is reached
    // through its door (or by the intro, which wakes the hero in bed).
    this.room = data.room ?? (this.buildingId === 'home' && this.mode === 'enter' && !this.spawnPos ? 'kitchen' : 'bedroom');
    if (data.returnX !== undefined && data.returnY !== undefined) {
      this.returnPos = { x: data.returnX, y: data.returnY };
    }
  }

  create() {
    const b = buildingById(this.buildingId);
    this.interactables = [];
    this.npcBlockers = this.physics.add.staticGroup();
    gameState.visited.add(b.id);

    this.drawRoom(b.template ?? 'house');
    this.placeFurniture(b.template ?? 'house');
    this.placeExamines(b);
    for (const spec of b.npcs) {
      this.makeNpc(spec);
      this.addInteractable({
        id: `npc-${spec.id}`, x: spec.x, y: spec.y, radius: 48,
        prompt: `Hablar con ${spec.name.split(',')[0]}`,
        action: () => this.talkTo(spec),
      });
    }
    if (b.chestItem) this.placeChest(b.chestItem);

    // Doors are crossed by walking through them — E is only for entering
    // houses from the street (and talking/opening things). No signs, no text.
    if (this.buildingId === 'home') {
      // Bottom-right doorway of the bedroom ↔ bottom-left doorway of the
      // kitchen: crossing it brings you out on the opposite side.
      if (this.room === 'kitchen') {
        this.drawLeftDoorway();
        this.drawStreetDoorway();
      } else {
        this.drawRightDoorway();
      }
    } else {
      // Ordinary houses: discreet mat at the bottom-centre door.
      this.add.rectangle(256, 298, 52, 16, 0x6e3a34).setStrokeStyle(1, 0xd7e6f5, 0.35).setDepth(296);
    }

    const wakeStart = this.isWakeStart();
    const sx = this.spawnPos?.x ?? (wakeStart ? HERO_BED_X + 44 : this.mode === 'start' ? 170 : 256);
    const sy = this.spawnPos?.y ?? (wakeStart ? BED_FOOT_Y + 16 : this.mode === 'start' ? 170 : 262);
    this.createPlayer(sx, sy);
    if (wakeStart) {
      // All three kids asleep; Luca stays in bed through the first acts and
      // only gets down once his mother explains the gravity of it.
      this.player.setVisible(false);
      this.facing = 'left';
      const glow = this.player.getData('glow') as Phaser.GameObjects.Image | undefined;
      glow?.setVisible(false);
      this.setupWakeLighting();
      this.createWakeFamily();
    }
    this.physics.add.collider(this.player, this.npcBlockers);
    this.createPrompt();
    this.setupInput();
    this.ensureUI();

    this.physics.world.setBounds(14, 46, RW - 28, RH - 52);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, RW, RH);
    cam.setBackgroundColor('#201812');
    cam.startFollow(this.player, true, 0.2, 0.2);
    cam.fadeIn(400, 12, 10, 8);
    this.time.delayedCall(150, () => {
      events.emit(EV.zone, { name: b.name, subtitle: this.subtitleFor(b.template ?? 'house') });
      events.emit(EV.hud);
    });

    if (this.mode === 'start' && !gameState.wokeUp) {
      let launched = false;
      const launchIntro = () => {
        if (launched) return;
        launched = true;
        if (!this.scene.isActive()) return;
        // Five acts with staging between them: Gary gets up, Lucrecia kneels
        // in tears and only then does Luca leave his bed to listen properly.
        this.dialogue(WAKE_ACT1, () => {
          this.brothersWake();
          this.time.delayedCall(600, () => this.dialogue(WAKE_ACT2, () => {
            this.heroGetsUp();
            this.time.delayedCall(650, () => this.dialogue(WAKE_ACT3, () => {
              // Grimburg's "¡Basta!" lands, then Lucrecia kneels in tears.
              this.motherKneels();
              this.time.delayedCall(800, () => this.dialogue(WAKE_ACT4, () => {
                // She calms herself before the final instructions.
                this.motherStands();
                this.time.delayedCall(550, () => this.dialogue(WAKE_ACT5, () => {
                  gameState.introPlaying = false;
                  gameState.wokeUp = true;
                  events.emit(EV.hud);
                  this.toast('VILLAESCARCHA', 'Lucrecia les dejó las tres mochilas junto a la puerta. El tren a la Patagonia sale en 30 minutos: salid ya, ¡y no miréis atrás!');
                }));
              }));
            }));
          }));
        });
      };
      const beginWake = () => this.beginWakeSequence(launchIntro);
      if (gameState.introPlayed) {
        // Arriving here right after the opening cinematic: the room is dark,
        // then somebody flips the light on and the hero gets up.
        this.time.delayedCall(500, beginWake);
      } else {
        const onStart = () => {
          events.off(EV.start, onStart);
          beginWake();
        };
        events.on(EV.start, onStart);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => events.off(EV.start, onStart));
      }
    }
  }

  /** First-ever entry to the hero's bedroom, straight from the intro. */
  private isWakeStart(): boolean {
    return this.buildingId === 'home' && this.mode === 'start' && !gameState.wokeUp;
  }

  /** The three beds along the back wall; the hero sleeps in bed 1 (right). */
  private placeHeroBeds() {
    // The painted back wall (windows, posters, shelves) and the wardrobe:
    // solid, so Luca can't walk up into/through the wall painting.
    this.addBlocker(RW / 2, 72, RW, 64);
    this.addBlocker(28, 100, 54, 54);
    for (const spot of BED_SPOTS) {
      this.add.image(spot.x, BED_FOOT_Y, spot.key)
        .setOrigin(0.5, 1)
        .setDisplaySize(BED_W, BED_H)
        .setDepth(BED_FOOT_Y);
      this.addBlocker(spot.x, BED_FOOT_Y - BED_H / 2, BED_W - 4, BED_H - 8);
    }
    if (this.isWakeStart()) {
      // Only heads on the pillows: the blankets cover the rest.
      // Bed 1 (right) Luca, bed 2 Gary, bed 3 Grimburg.
      this.sleepingHero = this.add.image(HERO_BED_X, BED_FOOT_Y - BED_H + 26, 'hero-pyjama', 1)
        .setCrop(2, 0, 12, 12)
        .setScale(1.7)
        .setDepth(BED_FOOT_Y + 1);
      this.sleepingGary = this.add.image(290, BED_FOOT_Y - BED_H + 26, 'char-gary')
        .setCrop(2, 0, 12, 9)
        .setScale(1.7)
        .setDepth(BED_FOOT_Y + 1);
      this.sleepingGrimburg = this.add.image(178, BED_FOOT_Y - BED_H + 26, 'char-grimburg')
        .setCrop(2, 1, 12, 9)
        .setScale(1.7)
        .setDepth(BED_FOOT_Y + 1);
    }
  }

  /** Near-total darkness with faint moon spill from the top windows. */
  private setupWakeLighting() {
    for (const wx of [128, 256, 384]) {
      this.add.image(wx, 12, 'glow').setBlendMode(Phaser.BlendModes.ADD)
        .setScale(1.6).setAlpha(0.07).setTint(0x9fc4ee).setDepth(901);
    }
    this.darkness = this.add.rectangle(0, 0, RW, RH, 0x05070f, 0.97)
      .setOrigin(0, 0).setDepth(900);
    this.lampGlow = this.add.image(RW / 2, 118, 'glow').setBlendMode(Phaser.BlendModes.ADD)
      .setScale(4.2).setAlpha(0).setTint(0xffc98a).setDepth(902);
  }

  /**
   * Sit in the dark a beat, then Lucrecia flips the light switch: click,
   * flicker, warm lamp. She comes in from the door rug to face the beds
   * and the caller starts the waking dialogue (the kids still in bed).
   */
  private beginWakeSequence(onReady: () => void) {
    if (this.wakeBegun) return;
    this.wakeBegun = true;
    if (!this.darkness) { onReady(); return; }
    gameState.introPlaying = true;
    this.time.delayedCall(1600, () => {
      if (!this.scene.isActive()) return;
      sfx.lightSwitch();
      const darkness = this.darkness!;
      const flicker: { alpha: number; duration: number; ease?: string }[] = [
        { alpha: 0.45, duration: 60, ease: 'Quad.out' },
        { alpha: 0.97, duration: 70 },
        { alpha: 0.62, duration: 55 },
        { alpha: 0.9, duration: 45 },
        { alpha: 0.06, duration: 280, ease: 'Sine.inOut' },
      ];
      const step = (i: number) => {
        if (!this.scene.isActive()) return;
        if (i >= flicker.length) {
          this.time.delayedCall(300, () => this.motherEnters(onReady));
          return;
        }
        const s = flicker[i];
        this.tweens.add({
          targets: darkness, alpha: s.alpha, duration: s.duration, ease: s.ease ?? 'Sine.inOut',
          onComplete: () => step(i + 1),
        });
      };
      step(0);
      this.tweens.add({ targets: this.lampGlow, alpha: 0.32, duration: 520, delay: 190, ease: 'Sine.inOut' });
    });
  }

  /**
   * The rest of the family for the wake-up scene (placeholder figures).
   * Lucrecia waits by the door rug with the three backpacks; Gary and
   * Grimburg only appear standing once the dialogue gets them out of bed.
   */
  private createWakeFamily() {
    this.motherImg = this.add.image(478, 288, 'char-mother')
      .setOrigin(0.5, 1).setScale(1.5).setDepth(288);
    this.garyImg = this.add.image(240, 212, 'char-gary')
      .setOrigin(0.5, 1).setScale(1.45).setDepth(212).setVisible(false);
    this.grimburgImg = this.add.image(138, 210, 'char-grimburg')
      .setOrigin(0.5, 1).setScale(1.5).setDepth(210).setVisible(false);
    this.addBlocker(240, 206, 22, 8);
    this.addBlocker(138, 204, 22, 8);
    // The three backpacks she brought, by the door.
    const packCols = [0xb08a5a, 0x5a7ab8, 0x7a8a5a];
    packCols.forEach((c, i) => {
      this.add.image(430 + i * 20, 262 - (i % 2) * 8, 'sack')
        .setOrigin(0.5, 1).setScale(0.85).setTint(c).setDepth(260);
    });
    // Family talk afterwards (simple placeholder lines for now).
    this.addInteractable({
      id: 'npc-gary', x: 240, y: 205, radius: 42, prompt: 'Hablar con Gary',
      action: () => this.dialogue([{ speaker: 'Gary', text: 'Ya voy, ya voy… ¿A la Patagonia? ¡Ni siquiera desayunamos!' }]),
    });
    this.addInteractable({
      id: 'npc-grimburg', x: 138, y: 203, radius: 42, prompt: 'Hablar con Grimburg',
      action: () => this.dialogue([{ speaker: 'Grimburg', text: 'Estoy listo. Mamá tiene razón: hay que moverse ya, y sin mirar atrás.' }]),
    });
    this.addInteractable({
      id: 'npc-lucrecia', x: 292, y: 230, radius: 46, prompt: 'Hablar con mamá',
      action: () => this.dialogue([{ speaker: 'Lucrecia', text: 'Vayan, hijos. El tren sale en 30 minutos. Los amo… y no miren hacia atrás.' }]),
    });
  }

  /** Lucrecia walks from the door rug to stand in front of the beds. */
  private motherEnters(onArrived: () => void) {
    const m = this.motherImg;
    if (!m) { onArrived(); return; }
    this.tweens.add({
      targets: m,
      x: 292,
      y: 236,
      duration: 1400,
      ease: 'Sine.inOut',
      onUpdate: () => m.setDepth(m.y),
      onComplete: () => {
        this.addBlocker(292, 230, 24, 9);
        onArrived();
      },
    });
  }

  /** Gary gets up stretching; Grimburg opens one eye and stands, serious. */
  private brothersWake() {
    this.sleepingGary?.setVisible(false);
    this.sleepingGrimburg?.setVisible(false);
    const gary = this.garyImg;
    const grim = this.grimburgImg;
    gary?.setVisible(true);
    grim?.setVisible(true);
    if (gary) {
      this.tweens.add({
        targets: gary, scaleY: 1.62, scaleX: 1.28, duration: 420, yoyo: true, hold: 260, ease: 'Sine.inOut',
        onComplete: () => gary.setScale(1.45),
      });
    }
    grim?.setAlpha(0.25);
    if (grim) this.tweens.add({ targets: grim, alpha: 1, duration: 700, ease: 'Sine.inOut' });
  }

  /** Lucrecia kneels in front of her children, overwhelmed. */
  private motherKneels() {
    const m = this.motherImg;
    if (!m) return;
    this.tweens.add({ targets: m, y: m.y + 13, scaleY: 1.18, duration: 650, ease: 'Sine.inOut' });
  }

  /** Lucrecia stands back up, calmer, to give the final instructions. */
  private motherStands() {
    const m = this.motherImg;
    if (!m) return;
    this.tweens.add({ targets: m, y: m.y - 13, scaleY: 1.5, duration: 700, ease: 'Sine.inOut' });
  }

  private heroGetsUp() {
    this.sleepingHero?.setVisible(false);
    this.player.setVisible(true);
    const glow = this.player.getData('glow') as Phaser.GameObjects.Image | undefined;
    glow?.setVisible(true);
    this.facing = 'left';
    this.player.setFrame(this.dirStart('left') + 1);
    this.tweens.add({ targets: this.player, y: this.player.y - 7, duration: 170, yoyo: true, ease: 'Sine.out' });
  }

  private subtitleFor(t: BuildingTemplate): string {
    if (this.buildingId === 'home' && this.room === 'kitchen') return 'La cocina-comedor de casa';
    switch (t) {
      case 'home': return 'Tu rincón en Villaescarcha';
      case 'bakery': return 'Huele a pan recién hecho';
      case 'tavern': return 'Calor, sopa y buenas historias';
      case 'library': return 'Silencio y páginas por descubrir';
      case 'forge': return 'Tres golpes y pasa';
      case 'hall': return 'Sellos, mapas y mucho papeleo';
      default: return 'Un rincón más de la ciudad';
    }
  }

  private drawRoom(_template: BuildingTemplate) {
    if (_template === 'home' && this.room === 'kitchen') {
      this.drawKitchenRoom();
      return;
    }
    if (_template === 'home') {
      // Hero's bedroom: painted background sprite (wardrobe, shelves,
      // posters, toys) filling the room; the three beds are placed on top.
      const tex = this.textures.get('bedroom-bg').get(0);
      const cover = Math.max(RW / tex.width, RH / tex.height);
      this.add.image(RW / 2, RH / 2, 'bedroom-bg').setScale(cover).setDepth(-100);
      return;
    }
    const g = this.add.graphics().setDepth(-100);
    // floor planks
    for (let y = 48; y < RH; y += 16) {
      for (let x = 0; x < RW; x += 64) {
        const shade = ((x / 64 + y / 16) % 2 === 0) ? 0x8a6242 : 0x7c5638;
        g.fillStyle(shade, 1); g.fillRect(x, y, 64, 16);
        g.fillStyle(0x6e4a33, 1); g.fillRect(x, y + 14, 64, 2);
      }
      g.fillStyle(0x6e4a33, 0.6); g.fillRect(((y * 7) % RW), y, 2, 16);
    }
    // rug in the centre (colour varies by home)
    const rugColors: Partial<Record<BuildingTemplate, number>> = {
      home: 0x7a3f4a, house: 0x6e4a5a, tavern: 0x8a5a34, library: 0x33555e,
      herbalist: 0x4a6e4a, bakery: 0xa06838, shop: 0x3f5a78, hall: 0x5a4a6e,
      forge: 0x6e4a3a, clockshop: 0x54426e,
    };
    g.fillStyle(rugColors[_template] ?? 0x7a3f4a, 1); g.fillRoundedRect(176, 196, 160, 84, 6);
    g.lineStyle(3, 0xd7b48a, 0.9); g.strokeRoundedRect(184, 204, 144, 68, 4);
    g.lineStyle(2, 0xe8dcc0, 0.5); g.strokeRoundedRect(200, 218, 112, 40, 3);
    g.fillStyle(0xe8dcc0, 0.7); g.fillCircle(256, 238, 6);
    // back wall
    g.fillStyle(0xdcc9a8, 1); g.fillRect(0, 0, RW, 52);
    g.fillStyle(0xbfae8c, 1); g.fillRect(0, 44, RW, 8);
    g.fillStyle(0xf4f9ff, 1); g.fillRect(0, 0, RW, 6); // snow-light line on top of wall
    // side walls
    g.fillStyle(0xcbb894, 1); g.fillRect(0, 52, 14, RH - 52); g.fillRect(RW - 14, 52, 14, RH - 52);
    // windows on the back wall: snowy daylight outside, curtains inside
    for (const wx of [120, 256, 392]) {
      g.fillStyle(0x6e4a33, 1); g.fillRect(wx - 20, 12, 40, 30);
      g.fillStyle(0xd9ecfa, 1); g.fillRect(wx - 16, 16, 32, 22);
      g.fillStyle(0xffffff, 1); g.fillPoints([{ x: wx - 16, y: 38 }, { x: wx - 4, y: 30 }, { x: wx + 8, y: 34 }, { x: wx + 16, y: 30 }, { x: wx + 16, y: 38 }], true);
      g.fillStyle(0xffffff, 1);
      g.fillRect(wx - 12, 20, 2, 2); g.fillRect(wx + 6, 22, 2, 2); g.fillRect(wx - 2, 26, 2, 2); g.fillRect(wx + 12, 27, 2, 2);
      g.lineStyle(2, 0x6e4a33, 1); g.lineBetween(wx, 16, wx, 38); g.lineBetween(wx - 16, 27, wx + 16, 27);
      // curtains
      g.fillStyle(0x8a3f4a, 1); g.fillRect(wx - 22, 10, 7, 30); g.fillRect(wx + 15, 10, 7, 30); g.fillRect(wx - 22, 8, 44, 6);
      g.fillStyle(0xd7b48a, 1); g.fillRect(wx - 22, 28, 7, 3); g.fillRect(wx + 15, 28, 7, 3);
      g.fillStyle(0xf4f9ff, 1); g.fillRect(wx - 22, 40, 44, 4);
    }
    // framed pictures between the windows
    for (const px of [188, 324]) {
      g.fillStyle(0x6e4a33, 1); g.fillRect(px - 17, 12, 34, 26);
      g.fillStyle(0xa8c8e8, 1); g.fillRect(px - 13, 16, 26, 18);
      g.fillStyle(0xffffff, 1); g.fillPoints([{ x: px - 13, y: 34 }, { x: px, y: 25 }, { x: px + 13, y: 34 }], true);
      g.fillStyle(0x3f7a4a, 1); g.fillTriangle(px - 3, 32, px + 3, 32, px, 24);
      g.fillStyle(0x6e4a33, 1); g.fillRect(px - 1, 32, 2, 3);
    }
    // exposed beams
    g.fillStyle(0x6e4a33, 0.8);
    for (const bx of [80, 200, 320, 440]) g.fillRect(bx, 0, 8, 52);
  }

  /** Kitchen-diner: painted background at 90% so the room reads a bit
   *  smaller next to Luca, over matching wall/floor colour bands. */
  private drawKitchenRoom() {
    const g = this.add.graphics().setDepth(-101);
    g.fillStyle(0xdfd0aa, 1); g.fillRect(0, 0, RW, 26); // wall band
    g.fillStyle(0x9c6538, 1); g.fillRect(0, 26, RW, RH - 26); // floor band
    const tex = this.textures.get('kitchen-bg').get(0);
    const cover = Math.max(RW / tex.width, RH / tex.height) * 0.9;
    this.add.image(RW / 2, RH / 2, 'kitchen-bg').setScale(cover).setDepth(-100);
  }

  /**
   * Threshold rugs marking the room change (bedroom bottom-right corner):
   * a proper little rug you step onto, not a dark shadow in the wall.
   */
  private drawRightDoorway() {
    this.drawThresholdRug(450);
  }

  /** Matching threshold rug on the kitchen's left wall, a bit lower. */
  private drawLeftDoorway() {
    this.drawThresholdRug(6, 193);
  }

  private drawThresholdRug(x: number, y = 270) {
    const w = 58;
    const h = 32;
    const g = this.add.graphics().setDepth(268);
    g.fillStyle(0x000000, 0.18); g.fillRoundedRect(x + 2, y + 3, w, h, 4); // soft contact shade
    g.fillStyle(0x8a3f3a, 1); g.fillRoundedRect(x, y, w, h, 4);
    g.lineStyle(2, 0xd7b48a, 0.9); g.strokeRoundedRect(x + 3, y + 3, w - 6, h - 6, 3);
    g.lineStyle(2, 0xe8dcc0, 0.55);
    g.lineBetween(x + 8, y + 10, x + w - 8, y + 10);
    g.lineBetween(x + 8, y + h - 10, x + w - 8, y + h - 10);
    g.fillStyle(0xe8dcc0, 0.85); g.fillCircle(x + w / 2, y + h / 2, 4);
    // fringe on the room-facing edge
    g.lineStyle(2, 0xd7b48a, 0.8);
    const fringeX = x === 6 ? x + w : x;
    for (let fy = y + 4; fy < y + h; fy += 6) {
      g.lineBetween(fringeX, fy, fringeX + (x === 6 ? 4 : -4), fy);
    }
  }

  /** Street door in the gap of the kitchen's bottom wall (its floor notch). */
  private drawStreetDoorway() {
    const g = this.add.graphics().setDepth(290);
    g.fillStyle(0x140d08, 0.45); g.fillRect(336, 300, 52, 18);
    g.fillStyle(0x6e3a34, 0.9); g.fillRect(340, 288, 44, 12);
    g.lineStyle(1, 0xd7e6f5, 0.3); g.strokeRect(340, 288, 44, 12);
  }

  private prop(key: string, x: number, y: number, w?: number, h?: number, blocker = true) {
    const img = this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y);
    if (w && h) img.setDisplaySize(w, h);
    if (blocker) this.addBlocker(x, y - 6, Math.min(w ?? 30, 46), 10);
    return img;
  }

  private placeKitchenFurniture() {
    // The dining table in the upper-right sector (kept modest next to Luca).
    const table = this.add.image(375, 198, 'kitchen-table')
      .setOrigin(0.5, 1).setDisplaySize(122, 118).setDepth(198);
    void table;
    // The sprite includes chairs on all four sides: block the whole
    // footprint (tabletop + chairs) so Luca can't walk through any of them.
    this.addBlocker(375, 139, 120, 116);
    // Counters/sink/shelves are baked into the kitchen background (left side).
    this.addBlocker(112, 92, 196, 64);
    // Painted back wall (shelves, clock, map) is solid too.
    this.addBlocker(RW / 2, 58, RW, 76);
    this.addLight(375, 135, 2.0, 0.14, 0xffd9a0, true);
    if (!gameState.wearingUniform) {
      // Folded uniform + backpack, small, toward the left corner of the table.
      const item = this.add.image(362, 162, 'uniform-item')
        .setOrigin(0.5, 1).setDisplaySize(33, 26).setDepth(199);
      const glow = this.add.image(362, 152, 'glow').setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.4).setAlpha(0.3).setDepth(198);
      this.tweens.add({ targets: glow, alpha: 0.5, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.addInteractable({
        id: 'uniform', x: 362, y: 186, radius: 52, prompt: 'Agarrar el uniforme y la mochila',
        action: () => this.pickUpUniform(item, glow),
      });
    }
  }

  /** Grab the uniform: the screen darkens, and when it lights up again Luca is changed. */
  private pickUpUniform(item: Phaser.GameObjects.Image, glow: Phaser.GameObjects.Image) {
    if (gameState.wearingUniform || this.transitioning) return;
    this.transitioning = true;
    sfx.pickup();
    const cam = this.cameras.main;
    cam.fadeOut(650, 0, 0, 0);
    this.time.delayedCall(680, () => {
      if (!this.scene.isActive()) return;
      gameState.wearingUniform = true;
      if (!gameState.inventory.includes('Diario de Luca')) gameState.addItem('Diario de Luca');
      this.interactables = this.interactables.filter((i) => i.id !== 'uniform');
      item.destroy();
      glow.destroy();
      this.player.setTexture('hero');
      this.player.setFrame(this.dirStart(this.facing) + 1);
      cam.fadeIn(650, 0, 0, 0);
      this.time.delayedCall(680, () => {
        this.transitioning = false;
        this.toast('¡LISTO!', 'Uniforme puesto y mochila a la espalda. En tu alforja quedó el diario de mamá: abrilo con [I]. ¡El tren sale en 30 minutos!');
      });
    });
  }

  private counterRow(y = 158) {
    for (const cx of [172, 256, 340]) this.prop('counter', cx, y, 86, 34, false);
    this.addBlocker(256, y - 8, 254, 14);
  }

  private placeFurniture(t: BuildingTemplate) {
    switch (t) {
      case 'home':
        if (this.room === 'kitchen') this.placeKitchenFurniture();
        else this.placeHeroBeds(); // painted room + three beds (1 rightmost)
        break;
      case 'bakery':
        this.prop('oven', 96, 150, 58, 58);
        this.prop('bookshelf', 430, 146, 64, 52);
        this.counterRow(170);
        this.prop('table', 120, 250, 52, 32); this.prop('crate', 452, 262, 24, 24);
        this.add.particles(96, 96, 'snowflake', { speedY: { min: -26, max: -12 }, lifespan: 700, scale: { start: 0.7, end: 0 }, tint: [0xffb36a, 0xff8a3c], frequency: 160, quantity: 1 }).setDepth(140);
        break;
      case 'tavern':
        this.prop('fireplace', 92, 124, 60, 60);
        this.counterRow(168);
        this.prop('table', 130, 240, 58, 34); this.prop('table', 300, 250, 58, 34);
        this.prop('barrel', 452, 250, 22, 32); this.prop('sack', 428, 262, 22, 22, false);
        this.add.particles(92, 108, 'snowflake', { speedY: { min: -30, max: -14 }, lifespan: 700, scale: { start: 0.8, end: 0 }, tint: [0xffb36a, 0xff8a3c, 0xffd98a], frequency: 130, quantity: 1 }).setDepth(150);
        break;
      case 'library':
        this.prop('bookshelf', 110, 116, 70, 56); this.prop('bookshelf', 256, 116, 70, 56); this.prop('bookshelf', 402, 116, 70, 56);
        this.prop('table', 170, 220, 66, 38); this.prop('table', 340, 220, 66, 38);
        this.prop('plant', 470, 250, 22, 28, false);
        break;
      case 'forge':
        this.prop('oven', 100, 126, 62, 62);
        this.prop('anvil', 210, 220, 44, 36);
        this.prop('counter', 400, 190, 110, 28);
        this.prop('barrel', 452, 272, 22, 32); this.prop('crate', 90, 262, 24, 24);
        this.add.particles(100, 102, 'snowflake', { speedY: { min: -34, max: -16 }, lifespan: 650, scale: { start: 0.8, end: 0 }, tint: [0xffb36a, 0xff8a3c], frequency: 120, quantity: 1 }).setDepth(150);
        break;
      case 'shop':
        this.prop('bookshelf', 120, 116, 68, 54); this.prop('bookshelf', 392, 116, 68, 54);
        this.counterRow(176);
        this.prop('crate', 96, 260, 26, 26); this.prop('sack', 140, 264, 24, 24, false); this.prop('barrel', 430, 262, 22, 32);
        break;
      case 'herbalist':
        this.prop('bookshelf', 110, 116, 64, 52);
        this.prop('table', 240, 220, 66, 38); this.prop('table', 380, 220, 58, 34);
        this.prop('plant', 150, 260, 24, 30, false); this.prop('plant', 330, 262, 22, 28, false); this.prop('plant', 452, 250, 22, 28, false);
        break;
      case 'hall':
        this.counterRow(176);
        this.prop('bookshelf', 430, 120, 64, 52);
        this.prop('table', 140, 250, 66, 38);
        this.prop('lamp', 84, 140, 16, 54, false);
        break;
      case 'clockshop':
        this.prop('bookshelf', 110, 118, 68, 54); this.prop('bookshelf', 402, 118, 68, 54);
        this.counterRow(176);
        this.prop('table', 160, 248, 60, 36); this.prop('table', 350, 248, 60, 36);
        break;
      default: // house
        this.prop('fireplace', 96, 124, 58, 58);
        this.prop('table', 260, 210, 66, 38);
        this.prop('bookshelf', 432, 118, 64, 52);
        this.prop('bed', 420, 252, 60, 36);
        this.prop('plant', 110, 262, 22, 28, false);
        this.add.particles(96, 108, 'snowflake', { speedY: { min: -26, max: -12 }, lifespan: 700, scale: { start: 0.7, end: 0 }, tint: [0xffb36a, 0xff8a3c], frequency: 170, quantity: 1 }).setDepth(140);
        break;
    }
    // The bedroom background already has its own decor baked in.
    if (t !== 'home') this.extraDecor(t);
  }

  /** Warm light pools, tabletop goods and a little lived-in clutter per room. */
  private extraDecor(t: BuildingTemplate) {
    // snowy daylight pooling from the windows
    this.addLight(256, 130, 3.2, 0.10, 0xcfe4ff, false);
    switch (t) {
      case 'home':
        this.addLight(92, 130, 1.6, 0.10, 0xffd9a0, false);
        this.goods(300, 196, 'tea'); this.goods(150, 230, 'books');
        this.prop('crate', 430, 252, 24, 24, false); this.prop('sack', 92, 262, 22, 22, false);
        break;
      case 'bakery':
        this.addLight(96, 150, 2.0, 0.20, 0xffb36a, true);
        this.goods(190, 168, 'bread'); this.goods(320, 168, 'bread'); this.goods(120, 250, 'bread');
        break;
      case 'tavern':
        this.addLight(92, 132, 2.2, 0.22, 0xffb36a, true);
        this.goods(130, 240, 'mugs'); this.goods(300, 250, 'mugs'); this.goods(300, 166, 'mugs');
        this.prop('bench', 210, 266, 46, 24, false);
        break;
      case 'library':
        this.goods(170, 220, 'books'); this.goods(340, 220, 'books'); this.goods(340, 220, 'tea');
        this.prop('bookshelf', 96, 258, 42, 34, false); this.prop('bookshelf', 438, 260, 42, 34, false);
        break;
      case 'forge':
        this.addLight(100, 134, 2.0, 0.20, 0xff9a4a, true);
        this.goods(210, 220, 'tools'); this.goods(400, 190, 'tools');
        this.prop('barrel', 356, 262, 22, 32, false);
        break;
      case 'shop':
        this.goods(256, 174, 'books'); this.goods(96, 260, 'tea');
        this.prop('bench', 300, 266, 46, 24, false);
        break;
      case 'herbalist':
        this.goods(240, 220, 'herbs'); this.goods(380, 220, 'herbs');
        this.prop('plant', 200, 150, 20, 26, false);
        this.addLight(240, 230, 1.6, 0.08, 0xe2ffd9, false);
        break;
      case 'hall':
        this.goods(140, 250, 'papers'); this.goods(256, 174, 'books');
        this.prop('plant', 462, 258, 22, 28, false);
        this.addLight(84, 150, 1.4, 0.18, 0xffd9a0, true);
        break;
      case 'clockshop':
        this.goods(160, 248, 'books'); this.goods(350, 248, 'tea'); this.goods(256, 174, 'tools');
        break;
      default:
        this.addLight(96, 132, 2.0, 0.20, 0xffb36a, true);
        this.goods(260, 210, 'tea');
        this.prop('crate', 150, 260, 24, 24, false);
        break;
    }
  }

  private addLight(x: number, y: number, scale: number, alpha: number, tint: number, flicker: boolean) {
    const img = this.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD)
      .setScale(scale).setAlpha(alpha).setTint(tint).setDepth(-60);
    if (flicker) {
      this.tweens.add({ targets: img, alpha: alpha * 0.7, duration: 700 + Math.random() * 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    return img;
  }

  private goods(x: number, y: number, kind: string) {
    const g = this.add.graphics().setDepth(y + 3);
    const sy = y - 20; // tabletop surface
    if (kind === 'bread') {
      for (const [dx, dy] of [[-14, 0], [2, -3], [16, 1]] as const) {
        g.fillStyle(0xd9a05a, 1); g.fillEllipse(x + dx, sy + dy, 15, 8);
        g.fillStyle(0xf2d8a8, 1); g.fillEllipse(x + dx - 2, sy + dy - 2, 8, 3);
      }
      g.fillStyle(0x8a6242, 1); g.fillRect(x - 22, sy + 3, 44, 3);
    } else if (kind === 'books') {
      const cols = [0xb8544a, 0x4a7ab8, 0x9ed08a];
      cols.forEach((c, i) => {
        g.fillStyle(c, 1); g.fillRect(x - 14 + i * 3, sy - i * 4, 24 - i * 3, 6);
        g.fillStyle(0xf2e7d5, 1); g.fillRect(x - 12 + i * 3, sy - i * 4 + 1, 4, 4);
      });
      g.fillStyle(0x6e4a33, 1); g.fillRect(x + 10, sy - 8, 10, 8);
    } else if (kind === 'mugs') {
      const cols = [0xf2e7d5, 0xb8544a, 0x8a6242];
      cols.forEach((c, i) => {
        const mx = x - 14 + i * 13;
        g.fillStyle(c, 1); g.fillRect(mx, sy - 6, 8, 8);
        g.lineStyle(2, c, 1); g.strokeCircle(mx + 10, sy - 2, 3);
        g.fillStyle(0x5a3a22, 1); g.fillRect(mx + 1, sy - 6, 6, 2);
      });
    } else if (kind === 'herbs') {
      g.fillStyle(0xb8544a, 1); g.fillRect(x - 5, sy - 2, 10, 7);
      g.fillStyle(0x5a9a5e, 1); g.fillCircle(x, sy - 8, 6); g.fillCircle(x - 6, sy - 5, 4); g.fillCircle(x + 6, sy - 5, 4);
      g.fillStyle(0xc9a0ff, 1); g.fillCircle(x - 2, sy - 10, 2); g.fillCircle(x + 3, sy - 7, 2);
    } else if (kind === 'tools') {
      g.lineStyle(3, 0x9aa2ab, 1); g.lineBetween(x - 14, sy, x + 6, sy - 8);
      g.fillStyle(0x9aa2ab, 1); g.fillRect(x + 4, sy - 11, 12, 5);
      g.fillStyle(0x6e4a33, 1); g.fillRect(x - 16, sy - 2, 12, 4);
      g.fillStyle(0x7a5230, 1); g.fillRect(x + 8, sy - 3, 10, 5);
    } else if (kind === 'papers') {
      g.fillStyle(0xf6ecd2, 1); g.fillRect(x - 14, sy - 8, 18, 10); g.fillRect(x - 4, sy - 5, 18, 10);
      g.lineStyle(1, 0x8a7a5e, 1); g.lineBetween(x - 11, sy - 4, x - 1, sy - 4); g.lineBetween(x - 1, sy - 1, x + 9, sy - 1);
      g.fillStyle(0xb8544a, 1); g.fillCircle(x + 8, sy, 3);
    } else { // tea
      g.fillStyle(0xf2e7d5, 1); g.fillCircle(x - 8, sy - 3, 6); g.fillRect(x - 14, sy + 1, 12, 3);
      g.fillStyle(0x4a7ab8, 1); g.fillEllipse(x + 8, sy - 2, 13, 8);
      g.lineStyle(2, 0x4a7ab8, 1); g.lineBetween(x + 14, sy - 4, x + 19, sy - 2);
      g.fillStyle(0xffffff, 1); g.fillCircle(x + 8, sy - 6, 2);
    }
  }

  private placeExamines(b: ReturnType<typeof buildingById>) {
    const examines = this.buildingId === 'home' && this.room === 'kitchen'
      ? KITCHEN_EXAMINES
      : b.examines;
    for (const ex of examines) {
      // a representative prop near each examine point (when it isn't already furniture).
      // Home's painted background already depicts these, so add nothing there.
      const id = ex.id;
      if (this.buildingId === 'home') {
        // (beds/wardrobe/window are part of the bedroom sprite)
      } else if (id === 'bed') this.prop('bed', ex.x, ex.y + 22, 60, 36, false);
      else if (id === 'oven') { /* oven placed by template */ }
      else if (id === 'fireplace') { /* placed by template */ }
      else if (id === 'shelf' || id === 'books' || id === 'clocks' || id === 'goods' || id === 'map') this.prop('bookshelf', ex.x, ex.y + 26, 58, 46, false);
      else if (id === 'herbs' || id === 'flowers') this.prop('plant', ex.x, ex.y + 24, 26, 32, false);
      else if (id === 'anvil') { /* placed */ }
      else if (id === 'bell') this.prop('lamp', ex.x, ex.y + 20, 14, 46, false);
      else if (id === 'globe' || id === 'pendulum' || id === 'photos') this.prop('table', ex.x, ex.y + 22, 52, 32, false);
      this.addInteractable({
        id: `ex-${ex.id}`, x: ex.x, y: ex.y, radius: 40, prompt: `Mirar: ${ex.label}`,
        action: () => { sfx.blip(); this.dialogue([{ speaker: ex.label, text: ex.text }]); },
      });
    }
  }

  private placeChest(item: string) {
    const b = buildingById(this.buildingId);
    const spots: Record<string, { x: number; y: number }> = {
      bakery: { x: 452, y: 196 }, tavern: { x: 452, y: 196 }, mirahouse: { x: 96, y: 262 },
      library: { x: 452, y: 196 }, herbalist: { x: 452, y: 196 }, clockhouse: { x: 96, y: 262 },
    };
    const p = spots[b.id] ?? { x: 452, y: 220 };
    const opened = gameState.openedChests.has(`chest-${b.id}`);
    const sprite = this.add.image(p.x, p.y, opened ? 'chest-open' : 'chest').setOrigin(0.5, 1).setScale(1.5).setDepth(p.y);
    this.addBlocker(p.x, p.y - 5, 30, 10);
    if (!opened) {
      const glow = this.add.image(p.x, p.y - 14, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(0.4).setAlpha(0.3).setDepth(p.y - 1);
      this.tweens.add({ targets: glow, alpha: 0.5, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.addInteractable({
      id: `chest-${b.id}`, x: p.x, y: p.y, radius: 40, prompt: opened ? 'Mirar el baúl' : 'Abrir el baúl',
      action: () => this.openChest(`chest-${b.id}`, item, sprite),
    });
    sprite.setData('buildingId', b.id);
    void sprite;
  }

  private exitInterior() {
    if (this.transitioning) return;
    this.transitioning = true;
    sfx.open();
    const cam = this.cameras.main;
    cam.fadeOut(260, 12, 10, 8);
    this.time.delayedCall(280, () => {
      this.scene.start('WorldScene', { returnX: this.returnPos.x, returnY: this.returnPos.y });
    });
  }

  /** Walk through a corner doorway into the other room of the house. */
  private goHomeRoom(room: 'bedroom' | 'kitchen', spawnX: number, spawnY: number) {
    if (this.transitioning) return;
    this.transitioning = true;
    sfx.open();
    const cam = this.cameras.main;
    cam.fadeOut(260, 12, 10, 8);
    this.time.delayedCall(280, () => {
      this.scene.start('InteriorScene', {
        buildingId: 'home',
        room,
        mode: 'enter',
        returnX: this.returnPos.x,
        returnY: this.returnPos.y,
        spawnX,
        spawnY,
      });
    });
  }

  /**
   * Doorways trigger by stepping into them (no E anywhere indoors):
   * bedroom bottom-right ↔ kitchen bottom-left (you come out on the
   * opposite side); bottom centre = street.
   */
  private checkDoorZones() {
    if (this.transitioning || !this.player?.body) return;
    const { x, y } = this.player;
    if (this.buildingId === 'home' && this.room === 'bedroom' && x >= 468 && y >= 270) {
      this.goHomeRoom('kitchen', 60, 213); // appears at the kitchen's left rug
      return;
    }
    if (this.buildingId === 'home' && this.room === 'kitchen' && x <= 52 && y >= 185 && y <= 243) {
      this.goHomeRoom('bedroom', 452, 262); // back by the bedroom's right rug
      return;
    }
    // Kitchen's street door sits in the gap of its bottom wall.
    if (this.buildingId === 'home' && this.room === 'kitchen' && y >= 284 && x >= 322 && x <= 402) {
      this.exitInterior();
      return;
    }
    if (y >= 284 && x >= 222 && x <= 290) this.exitInterior();
  }

  update() {
    const blocked = this.updateCommon();
    if (!blocked) this.checkDoorZones();
  }
}
