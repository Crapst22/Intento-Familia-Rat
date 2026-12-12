import Phaser from 'phaser';
import { EV, events, gameState } from '../game/state';
import { Facing, FONT_BODY, VIEW_W } from '../game/constants';
import { sfx } from '../game/audio';
import type { NpcSpec } from '../game/cityData';
import type { UIScene } from './UIScene';

export interface Interactable {
  id: string;
  x: number;
  y: number;
  radius: number;
  prompt: string;
  action: () => void;
  active?: () => boolean;
  /** dynamic position (walkers) */
  getPos?: () => { x: number; y: number };
}

type KeyMap = Record<string, Phaser.Input.Keyboard.Key>;

export abstract class LivingScene extends Phaser.Scene {
  protected player!: Phaser.Physics.Arcade.Sprite;
  protected playerShadow!: Phaser.GameObjects.Image;
  protected keys!: KeyMap;
  protected facing: Facing = 'down';
  protected walking = false;
  protected npcBlockers!: Phaser.Physics.Arcade.StaticGroup;
  protected interactables: Interactable[] = [];
  protected current: Interactable | null = null;
  private promptText!: Phaser.GameObjects.Text;
  private promptBg!: Phaser.GameObjects.Graphics;
  private touchInteractConsumed = false;

  protected get ui(): UIScene | null {
    const s = this.scene.get('UIScene');
    return s ? (s as UIScene) : null;
  }

  protected ensureUI() {
    if (!this.scene.isActive('UIScene') && !this.scene.isPaused('UIScene')) this.scene.launch('UIScene');
  }

  protected setupInput() {
    const kb = this.input.keyboard;
    if (!kb) return;
    this.keys = kb.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      interact: Phaser.Input.Keyboard.KeyCodes.E,
      interact2: Phaser.Input.Keyboard.KeyCodes.K,
      run: Phaser.Input.Keyboard.KeyCodes.SHIFT,
    }) as KeyMap;
    kb.addCapture(['SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'ENTER']);
  }

  protected createPrompt() {
    this.promptBg = this.add.graphics().setDepth(5000).setVisible(false);
    this.promptText = this.add.text(0, 0, '', {
      fontFamily: FONT_BODY, fontSize: '17px', color: '#eef6ff', padding: { x: 6, y: 2 },
    }).setOrigin(0.5, 1).setDepth(5001).setVisible(false).setShadow(1, 2, '#10161f', 2);
  }

  protected createPlayer(x: number, y: number) {
    this.playerShadow = this.add.image(x, y - 3, 'shadow').setScale(1.1).setDepth(y - 2);
    this.player = this.physics.add.sprite(x, y, gameState.wearingUniform ? 'hero' : 'hero-pyjama', 1);
    this.player.setOrigin(0.5, 1).setScale(1.5).setDepth(y);
    this.player.setCollideWorldBounds(true);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(10, 7); body.setOffset(3, 16); body.setMaxVelocity(175, 175); body.setDrag(900, 900);
    const glow = this.add.image(x, y - 18, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(0.55).setAlpha(0.18).setDepth(y + 900);
    glow.setData('playerGlow', true);
    this.player.setData('glow', glow);
  }

  protected addBlocker(x: number, y: number, w: number, h: number, group?: Phaser.Physics.Arcade.StaticGroup) {
    const rect = this.add.rectangle(x, y, w, h, 0x000000, 0);
    this.physics.add.existing(rect, true);
    (group ?? this.npcBlockers).add(rect);
    return rect;
  }

  protected makeNpc(spec: NpcSpec): Phaser.GameObjects.Sprite {
    const scale = (spec.scale ?? 1) * 1.5;
    const sprite = this.add.sprite(spec.x, spec.y, spec.sheet, spec.sheet === 'hero' ? 1 : 1)
      .setOrigin(0.5, 1).setScale(scale).setDepth(spec.y);
    if (spec.tint !== undefined) sprite.setTint(spec.tint);
    const dir = spec.facing ?? 'down';
    const start = dir === 'down' ? 0 : dir === 'right' ? 4 : dir === 'up' ? 8 : 12;
    sprite.setFrame(start + 1);
    this.add.image(spec.x, spec.y - 2, 'shadow').setScale(scale * 0.8).setDepth(spec.y - 1);
    this.addBlocker(spec.x, spec.y - 4, 14 * (spec.scale ?? 1), 8);
    sprite.setData('npcId', spec.id);
    return sprite;
  }

  protected talkTo(spec: NpcSpec) {
    const count = gameState.talkCounts[spec.id] ?? 0;
    gameState.talkCounts[spec.id] = count + 1;
    gameState.talked.add(spec.id);
    const lines = spec.lines(count).map((text) => ({ speaker: spec.name, text }));
    this.dialogue(lines);
    events.emit(EV.hud);
  }

  protected dialogue(lines: { speaker: string | null; text: string }[], onDone?: () => void) {
    const ui = this.ui;
    if (!ui) { onDone?.(); return; }
    this.player.setVelocity(0, 0);
    this.walking = false;
    ui.startDialogue(lines, onDone);
  }

  protected toast(title: string, text: string) {
    events.emit(EV.toast, { title, text, tone: 'warm' });
  }

  protected openChest(id: string, item: string, sprite: Phaser.GameObjects.Image) {
    if (gameState.openedChests.has(id)) {
      this.dialogue([{ speaker: null, text: 'El baúl está abierto y vacío. Ya te llevaste lo bueno.' }]);
      return;
    }
    gameState.openedChests.add(id);
    sprite.setTexture('chest-open');
    sfx.open();
    this.tweens.add({ targets: sprite, y: sprite.y - 4, duration: 140, yoyo: true });
    if (item.includes('monedas')) {
      gameState.coins += 25;
      gameState.addItem(item);
      this.dialogue([
        { speaker: 'Baúl', text: 'Dentro, entre papeles amarillentos, hay una bolsa bien atada.' },
        { speaker: null, text: `Has encontrado: ${item}. ¡Villaescarcha premia a los curiosos!` },
      ]);
    } else {
      gameState.addItem(item);
      this.dialogue([
        { speaker: 'Baúl', text: 'Al abrirlo, algo brilla entre el polvo y la lavanda seca.' },
        { speaker: null, text: `Has encontrado: ${item}. Se guarda en tu alforja [I].` },
      ]);
    }
    events.emit(EV.hud);
  }

  protected addInteractable(it: Interactable) { this.interactables.push(it); }

  protected dirStart(dir: Facing) { return dir === 'down' ? 0 : dir === 'right' ? 4 : dir === 'up' ? 8 : 12; }

  protected refreshIdle() {
    this.player.anims.stop();
    this.player.setFrame(this.dirStart(this.facing) + 1);
    this.walking = false;
    const glow = this.player.getData('glow') as Phaser.GameObjects.Image | undefined;
    glow?.setPosition(this.player.x, this.player.y - 20);
  }

  protected updateCommon(): boolean {
    if (!this.player?.body) return true;
    const ui = this.ui;
    this.player.setDepth(this.player.y);
    this.playerShadow.setPosition(this.player.x, this.player.y - 3).setDepth(this.player.y - 2);
    const glow = this.player.getData('glow') as Phaser.GameObjects.Image | undefined;
    if (glow) glow.setPosition(this.player.x, this.player.y - 20).setDepth(this.player.y + 900);

    const blocked = !gameState.started || (ui ? ui.isInputBlocked() : false);
    this.updatePrompt(blocked);
    if (blocked) {
      this.player.setVelocity(0, 0);
      if (this.walking) this.refreshIdle();
      return true;
    }
    this.handleMovement(ui);
    // interact keys
    const k = this.keys;
    const justInteract = k && (Phaser.Input.Keyboard.JustDown(k.interact) || Phaser.Input.Keyboard.JustDown(k.interact2));
    const touchWant = ui?.touch.interact ?? false;
    if (justInteract || (touchWant && !this.touchInteractConsumed)) {
      this.touchInteractConsumed = touchWant;
      if (this.current) this.current.action();
    }
    if (!touchWant) this.touchInteractConsumed = false;
    return false;
  }

  private handleMovement(ui: UIScene | null) {
    const k = this.keys;
    if (!k) return;
    let x = 0, y = 0;
    if (k.left.isDown || k.a.isDown) x -= 1;
    if (k.right.isDown || k.d.isDown) x += 1;
    if (k.up.isDown || k.w.isDown) y -= 1;
    if (k.down.isDown || k.s.isDown) y += 1;
    const t = ui?.touch;
    if (t) { x += t.dx; y += t.dy; }
    if (x === 0 && y === 0) {
      this.player.setVelocity(0, 0);
      if (this.walking) this.refreshIdle();
      return;
    }
    const len = Math.hypot(x, y);
    const run = k.run.isDown || (t?.run ?? false);
    gameState.running = run;
    const speed = run ? 170 : 105;
    this.player.anims.timeScale = run ? 1.5 : 1;
    this.player.setVelocity((x / len) * speed, (y / len) * speed);
    this.facing = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
    this.walking = true;
    const animPrefix = this.player.texture.key === 'hero-pyjama' ? 'pyjama-walk-' : 'walk-';
    this.player.anims.play(`${animPrefix}${this.facing}`, true);
  }

  private updatePrompt(blocked: boolean) {
    this.promptText.setVisible(false);
    this.promptBg.setVisible(false);
    this.current = null;
    if (blocked || !this.player) return;
    let best: Interactable | null = null;
    let bestD = Infinity;
    for (const it of this.interactables) {
      if (it.active && !it.active()) continue;
      const p = it.getPos ? it.getPos() : it;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y);
      if (d < it.radius && d < bestD) { bestD = d; best = it; }
    }
    this.current = best;
    if (!best) return;
    const label = `[E] ${best.prompt}`;
    this.promptText.setText(label).setVisible(true);
    const w = Math.ceil(this.promptText.width) + 14;
    const h = Math.ceil(this.promptText.height) + 4;
    const cam = this.cameras.main;
    const cx = Phaser.Math.Clamp(this.player.x, cam.scrollX + w / 2 + 4, cam.scrollX + VIEW_W - w / 2 - 4);
    const anchorY = Math.max(this.player.y - 56, cam.scrollY + h + 6);
    const px = cx - w / 2;
    const py = anchorY - h;
    this.promptText.setPosition(cx, anchorY);
    this.promptBg.clear();
    this.promptBg.fillStyle(0x10161f, 0.85); this.promptBg.fillRoundedRect(px - 1, py - 1, w + 2, h + 2, 4);
    this.promptBg.fillStyle(0x27313e, 0.95); this.promptBg.fillRoundedRect(px, py, w, h, 3);
    this.promptBg.lineStyle(1, 0xd7e6f5, 0.6); this.promptBg.strokeRoundedRect(px, py, w, h, 3);
    this.promptBg.setVisible(true);
  }

  protected showZoneOnce(name: string, subtitle: string, key: string, seen: Set<string>) {
    if (seen.has(key)) return;
    seen.add(key);
    events.emit(EV.zone, { name, subtitle });
  }

  protected burst(x: number, y: number, n: number, tint: number) {
    for (let i = 0; i < n; i++) {
      const s = this.add.image(x, y, 'snowflake').setTint(tint).setDepth(y + 30).setScale(0.8);
      const a = Math.random() * Math.PI * 2;
      const d = 14 + Math.random() * 22;
      this.tweens.add({
        targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 10,
        alpha: 0, duration: 420 + Math.random() * 300, onComplete: () => s.destroy(),
      });
    }
  }
}
