import Phaser from 'phaser';
import { EV, ToastPayload, events, gameState } from '../game/state';
import { FONT_BODY, FONT_PIXEL, UI, VIEW_H, VIEW_W } from '../game/constants';
import { sfx } from '../game/audio';

export interface DialogueLine { speaker: string | null; text: string }

interface UIKeys {
  enter: Phaser.Input.Keyboard.Key; space: Phaser.Input.Keyboard.Key;
  interact: Phaser.Input.Keyboard.Key; interact2: Phaser.Input.Keyboard.Key;
  journal: Phaser.Input.Keyboard.Key; escape: Phaser.Input.Keyboard.Key;
  mute: Phaser.Input.Keyboard.Key;
}

export const touchState = { dx: 0, dy: 0, run: false, interact: false };

export class UIScene extends Phaser.Scene {
  touch = touchState;
  private keys!: UIKeys;
  private titleVisible = true;
  private dialogueActive = false;
  private inventoryOpen = false;

  private titleLayer!: Phaser.GameObjects.Container;
  private dialogueLayer!: Phaser.GameObjects.Container;
  private inventoryLayer!: Phaser.GameObjects.Container;
  private diaryLayer!: Phaser.GameObjects.Container;
  private diaryNotesText!: Phaser.GameObjects.Text;
  private diaryInputText!: Phaser.GameObjects.Text;
  private diaryOpen = false;
  private diaryInput = '';
  private toastLayer!: Phaser.GameObjects.Container;

  private objectiveText!: Phaser.GameObjects.Text;
  private coinsText!: Phaser.GameObjects.Text;
  private hudObjects: Phaser.GameObjects.GameObject[] = [];
  private portrait!: Phaser.GameObjects.Image;
  private portraitFrame!: Phaser.GameObjects.Graphics;
  private nameText!: Phaser.GameObjects.Text;
  private bodyText!: Phaser.GameObjects.Text;
  private indicator!: Phaser.GameObjects.Text;
  private lines: DialogueLine[] = [];
  private lineIndex = 0;
  private typing = false;
  private typeEvent?: Phaser.Time.TimerEvent;
  private fullLine = '';
  private onDone?: () => void;
  private openedAt = 0;

  private toastTitle!: Phaser.GameObjects.Text;
  private toastBody!: Phaser.GameObjects.Text;
  private toastPanel!: Phaser.GameObjects.Graphics;
  private toastTimer?: Phaser.Time.TimerEvent;
  private prevTouchInteract = false;

  constructor() { super('UIScene'); }

  create() {
    this.input.keyboard?.addCapture(['SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'ENTER']);
    this.setupKeys();
    this.buildHud();
    this.buildTitle();
    this.buildDialogue();
    this.buildToast();
    this.buildDiary();
    this.setupDiaryKeys();
    this.inventoryLayer = this.add.container(0, 0).setDepth(400).setVisible(false);
    this.refreshHud();
    this.bindEvents();
    this.cameras.main.fadeIn(350, 10, 14, 20);
  }

  isInputBlocked() { return this.titleVisible || this.dialogueActive || this.inventoryOpen || this.diaryOpen || gameState.introPlaying; }

  private setupKeys() {
    const kb = this.input.keyboard;
    if (!kb) return;
    this.keys = kb.addKeys({
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      interact: Phaser.Input.Keyboard.KeyCodes.E,
      interact2: Phaser.Input.Keyboard.KeyCodes.K,
      journal: Phaser.Input.Keyboard.KeyCodes.I,
      escape: Phaser.Input.Keyboard.KeyCodes.ESC,
      mute: Phaser.Input.Keyboard.KeyCodes.M,
    }) as UIKeys;
  }

  private style(size: number, color: string = UI.text, family: string = FONT_BODY): Phaser.Types.GameObjects.Text.TextStyle {
    return { fontFamily: family, fontSize: `${size}px`, color };
  }

  private panel(x: number, y: number, w: number, h: number, alpha = 0.95): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    g.fillStyle(UI.panelDark, 0.92); g.fillRoundedRect(x - 2, y - 2, w + 4, h + 4, 5);
    g.fillStyle(UI.panel, alpha); g.fillRoundedRect(x, y, w, h, 4);
    g.lineStyle(2, UI.border, 1); g.strokeRoundedRect(x, y, w, h, 4);
    g.lineStyle(1, UI.borderLight, 0.35); g.strokeRoundedRect(x + 2, y + 2, w - 4, h - 4, 3);
    return g;
  }

  private buildHud() {
    const plate = this.panel(8, 8, 268, 50, 0.78); plate.setDepth(50);
    const plateTitle = this.add.text(16, 11, 'VILLAESCARCHA', this.style(8, UI.gold, FONT_PIXEL)).setDepth(51);
    this.objectiveText = this.add.text(16, 25, '', { ...this.style(13, UI.dim), wordWrap: { width: 252 } }).setDepth(51);
    const plate2 = this.panel(362, 8, 110, 40, 0.78); plate2.setDepth(50);
    this.coinsText = this.add.text(372, 14, '● 0', this.style(9, UI.gold, FONT_PIXEL)).setDepth(51);
    const alforja = this.add.text(372, 30, '[I] Alforja', this.style(13, UI.dim)).setDepth(51);
    this.hudObjects = [plate, plateTitle, this.objectiveText, plate2, this.coinsText, alforja];
  }

  /** HUD plates stay hidden while the opening cinematic owns the screen. */
  private applyHudVisibility() {
    const visible = !gameState.introPlaying;
    for (const o of this.hudObjects) {
      if ('setVisible' in o) (o as Phaser.GameObjects.Text).setVisible(visible);
    }
  }

  private buildTitle() {
    this.titleLayer = this.add.container(0, 0).setDepth(500);
    const dim = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x0d141d, 0.93).setOrigin(0, 0);
    const glow = this.add.image(VIEW_W / 2, 78, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(1.5).setAlpha(0.25);
    this.tweens.add({ targets: glow, alpha: 0.4, scale: 1.7, duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const hero = this.add.image(VIEW_W / 2 - 110, 86, 'portrait-pyjama').setDisplaySize(72, 72);
    this.tweens.add({ targets: hero, y: 82, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const lampImg = this.add.image(VIEW_W / 2 + 110, 84, 'lamp').setScale(0.55);
    this.tweens.add({ targets: lampImg, y: 80, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const eyebrow = this.add.text(VIEW_W / 2, 120, 'UNA DEMO DE CIUDAD VIVA', this.style(9, UI.dim, FONT_PIXEL)).setOrigin(0.5);
    const title = this.add.text(VIEW_W / 2, 140, 'VILLAESCARCHA', this.style(24, UI.gold, FONT_PIXEL)).setOrigin(0.5).setStroke('#22303f', 5).setShadow(2, 3, '#0d141d', 2);
    const sub = this.add.text(VIEW_W / 2, 164, 'Despiertas de un sueño extraño. La ciudad te está esperando.', this.style(17, UI.text)).setOrigin(0.5);
    const prompt = this.add.text(VIEW_W / 2, 192, 'PULSA ENTER PARA DESPERTAR', this.style(9, UI.gold, FONT_PIXEL)).setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const controls = this.add.text(VIEW_W / 2, 218,
      'WASD / flechas: pasear · Shift: correr · E: hablar, abrir, entrar\nI: alforja · M: sonido',
      { ...this.style(14, UI.dim), align: 'center', lineSpacing: 3 }).setOrigin(0.5, 0);
    const credit = this.add.text(VIEW_W - 8, VIEW_H - 6, 'Demo jugable · Phaser 3', this.style(12, '#7d93ab')).setOrigin(1, 1);
    this.titleLayer.add([dim, glow, hero, lampImg, eyebrow, title, sub, prompt, controls, credit]);
  }

  private buildDialogue() {
    this.dialogueLayer = this.add.container(0, 0).setDepth(300).setVisible(false);
    const panel = this.panel(8, 186, 464, 76, 0.97);
    this.portrait = this.add.image(20, 194, 'portrait-hero').setOrigin(0, 0).setDisplaySize(56, 56);
    const frame = this.add.graphics(); frame.lineStyle(2, UI.border, 0.9); frame.strokeRoundedRect(19, 193, 58, 58, 4);
    this.portraitFrame = frame;
    this.nameText = this.add.text(20, 176, '', { ...this.style(7, UI.gold, FONT_PIXEL), backgroundColor: '#151d27', padding: { x: 6, y: 4 } });
    this.bodyText = this.add.text(88, 198, '', { ...this.style(19, UI.text), wordWrap: { width: 372 }, lineSpacing: 1 });
    this.indicator = this.add.text(450, 248, '▼', this.style(14, UI.gold)).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: this.indicator, y: 252, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.dialogueLayer.add([panel, this.portrait, frame, this.nameText, this.bodyText, this.indicator]);
  }

  private buildToast() {
    this.toastLayer = this.add.container(0, 0).setDepth(350).setVisible(false);
    this.toastPanel = this.panel(16, 64, 252, 44, 0.96);
    this.toastTitle = this.add.text(26, 68, '', this.style(8, UI.gold, FONT_PIXEL)).setOrigin(0, 0);
    this.toastBody = this.add.text(26, 84, '', { ...this.style(15, UI.text), wordWrap: { width: 232 } }).setOrigin(0, 0);
    this.toastLayer.add([this.toastPanel, this.toastTitle, this.toastBody]);
  }

  /** Luca's diary as an open book: written notes left, blank lines right. */
  private buildDiary() {
    this.diaryLayer = this.add.container(0, 0).setDepth(450).setVisible(false);
    const dim = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x0d141d, 0.88).setOrigin(0, 0);
    const g = this.add.graphics();
    g.fillStyle(0x151d27, 1); g.fillRoundedRect(54, 34, 372, 204, 8); // table shadow
    g.fillStyle(0x6e2f2c, 1); g.fillRoundedRect(58, 38, 364, 196, 6); // leather cover
    g.lineStyle(2, 0xd7b48a, 0.8); g.strokeRoundedRect(62, 42, 356, 188, 5);
    g.fillStyle(0xf6ecd2, 1); // pages
    g.fillRoundedRect(70, 48, 170, 176, 3);
    g.fillRoundedRect(242, 48, 170, 176, 3);
    g.lineStyle(2, 0xb9a67e, 1); g.lineBetween(241, 50, 241, 222); // spine
    g.lineStyle(1, 0x8a7a5e, 0.45); // ruled lines on the writing page
    for (let y = 96; y <= 216; y += 18) g.lineBetween(254, y, 400, y);
    const title = this.add.text(155, 56, 'DIARIO DE LUCA', { ...this.style(9, '#6e2f2c', FONT_PIXEL) }).setOrigin(0.5, 0);
    this.diaryNotesText = this.add.text(82, 80, '', {
      fontFamily: FONT_BODY, fontSize: '14px', color: '#4a3826',
      wordWrap: { width: 148 }, lineSpacing: 2, maxLines: 9,
    });
    const newTitle = this.add.text(327, 56, 'ESCRIBIR', { ...this.style(9, '#6e2f2c', FONT_PIXEL) }).setOrigin(0.5, 0);
    this.diaryInputText = this.add.text(254, 82, '', {
      fontFamily: FONT_BODY, fontSize: '15px', color: '#33261a',
      wordWrap: { width: 148 }, lineSpacing: 2,
    });
    const hint = this.add.text(VIEW_W / 2, 242, '[ENTER] guardar nota · [ESC] cerrar · [I] alforja', this.style(14, UI.dim)).setOrigin(0.5, 0);
    this.diaryLayer.add([dim, g, title, this.diaryNotesText, newTitle, this.diaryInputText, hint]);
  }

  private setupDiaryKeys() {
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (!this.diaryOpen) return;
      if (event.repeat) return;
      if (event.code === 'Escape' || event.code === 'KeyI') { this.closeDiary(); return; }
      if (event.code === 'Enter' || event.code === 'NumpadEnter') {
        const note = this.diaryInput.trim();
        if (note) {
          gameState.notes.push(note);
          sfx.pickup();
        }
        this.diaryInput = '';
        this.refreshDiary();
        return;
      }
      if (event.code === 'Backspace') {
        this.diaryInput = this.diaryInput.slice(0, -1);
        this.refreshDiary();
        return;
      }
      if (event.key && event.key.length === 1 && this.diaryInput.length < 90) {
        this.diaryInput += event.key;
        this.refreshDiary();
      }
    });
  }

  private openDiary() {
    this.diaryOpen = true;
    this.diaryInput = '';
    this.refreshDiary();
    this.diaryLayer.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.diaryLayer, alpha: 1, duration: 160 });
  }

  private closeDiary() {
    this.diaryOpen = false;
    this.diaryLayer.setVisible(false);
    this.refreshHud();
  }

  private refreshDiary() {
    const shown = gameState.notes.slice(-5);
    this.diaryNotesText.setText(shown.map((n) => `• ${n}`).join('\n'));
    this.diaryInputText.setText(this.diaryInput + '▌');
  }

  private bindEvents() {
    const onHud = () => this.refreshHud();
    const onToast = (p: ToastPayload) => this.showToast(p);
    events.on(EV.hud, onHud); events.on(EV.toast, onToast);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      events.off(EV.hud, onHud); events.off(EV.toast, onToast);
    });
  }

  private refreshHud() {
    this.objectiveText.setText(gameState.objective);
    this.coinsText.setText(`● ${gameState.coins}`);
    this.applyHudVisibility();
  }

  private showToast(p: ToastPayload) {
    this.toastTimer?.remove();
    this.toastLayer.setVisible(true).setAlpha(0);
    this.toastTitle.setText(p.title ?? ''); this.toastTitle.setVisible(Boolean(p.title));
    this.toastBody.setText(p.text);
    const hasTitle = Boolean(p.title);
    const bodyH = this.toastBody.height;
    const panelH = (hasTitle ? 18 : 0) + bodyH + 12;
    const top = 64;
    this.toastTitle.setY(top + 4);
    this.toastBody.setY(hasTitle ? top + 19 : top + 6);
    this.toastPanel.clear();
    this.toastPanel.fillStyle(UI.panelDark, 0.92); this.toastPanel.fillRoundedRect(16, top, 252, panelH, 5);
    this.toastPanel.fillStyle(UI.panel, 0.96); this.toastPanel.fillRoundedRect(18, top + 2, 248, panelH - 4, 4);
    this.toastPanel.lineStyle(2, UI.border, 1); this.toastPanel.strokeRoundedRect(18, top + 2, 248, panelH - 4, 4);
    this.tweens.killTweensOf(this.toastLayer);
    this.tweens.add({ targets: this.toastLayer, alpha: 1, duration: 160 });
    this.toastTimer = this.time.delayedCall(3900, () => {
      this.tweens.add({ targets: this.toastLayer, alpha: 0, duration: 300, onComplete: () => this.toastLayer.setVisible(false) });
    });
  }

  private beginPlay() {
    if (!this.titleVisible) return;
    this.titleVisible = false;
    sfx.unlock();
    gameState.started = true;
    this.tweens.add({ targets: this.titleLayer, alpha: 0, duration: 450, onComplete: () => this.titleLayer.setVisible(false) });
    // First run: this ENTER unlocks audio and resumes the opening cinematic
    // (IntroScene, paused under the title). It wakes the hero itself when
    // the bang lands. Fall back to the old immediate start if it is absent
    // (e.g. lab scenes that skip the intro).
    if (!gameState.introPlayed && this.scene.isPaused('IntroScene')) {
      gameState.introPlayed = true;
      gameState.introPlaying = true;
      this.scene.resume('IntroScene');
    } else {
      events.emit(EV.start);
    }
    this.refreshHud();
  }

  startDialogue(lines: DialogueLine[], onDone?: () => void) {
    if (!lines.length) { onDone?.(); return; }
    this.lines = lines; this.lineIndex = 0; this.onDone = onDone;
    this.dialogueActive = true; this.openedAt = this.time.now;
    this.dialogueLayer.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.dialogueLayer, alpha: 1, duration: 150 });
    this.showLine();
  }

  private showLine() {
    const line = this.lines[this.lineIndex];
    if (!line) { this.closeDialogue(); return; }
    this.nameText.setText(line.speaker ?? ''); this.nameText.setVisible(Boolean(line.speaker));
    // Family members get their (placeholder) portraits; unknown speakers don't.
    const lucaPortrait = gameState.wearingUniform ? 'portrait-hero' : 'portrait-pyjama';
    const portraitBySpeaker: Record<string, string> = {
      'Tú': lucaPortrait,
      Luca: lucaPortrait,
      Gary: 'char-gary',
      Grimburg: 'char-grimburg',
      Lucrecia: 'char-mother',
    };
    const portraitTex = line.speaker ? portraitBySpeaker[line.speaker] : lucaPortrait;
    const showPortrait = line.speaker === null || Boolean(portraitTex);
    if (portraitTex) {
      this.portrait.setTexture(portraitTex);
      const frame = this.portrait.texture.get(portraitTex);
      const h = 52;
      const w = Math.max(12, Math.round((h * frame.width) / frame.height));
      this.portrait.setDisplaySize(w, h);
      this.portrait.setPosition(20 + Math.max(0, (56 - w) / 2), 196);
    }
    this.portrait.setVisible(showPortrait);
    this.portraitFrame.setVisible(showPortrait);
    this.bodyText.setX(showPortrait ? 88 : 26);
    this.bodyText.setWordWrapWidth(showPortrait ? 372 : 430);
    this.fullLine = line.text;
    // Long lines shrink a touch so they never spill out of the dialogue box.
    this.bodyText.setFontSize(this.fullLine.length > 135 ? '15px' : this.fullLine.length > 105 ? '17px' : '19px');
    this.bodyText.setText(''); this.indicator.setAlpha(0); this.typing = true;
    this.typeEvent?.remove();
    let i = 0;
    if (this.fullLine.length === 0) { this.typing = false; this.indicator.setAlpha(1); return; }
    this.typeEvent = this.time.addEvent({
      delay: 18, repeat: this.fullLine.length - 1,
      callback: () => {
        i++; this.bodyText.setText(this.fullLine.slice(0, i));
        if (i % 4 === 0) sfx.blip();
        if (i >= this.fullLine.length) { this.typing = false; this.indicator.setAlpha(1); }
      },
    });
  }

  private advanceDialogue() {
    if (this.time.now - this.openedAt < 140) return;
    if (this.typing) {
      this.typeEvent?.remove(); this.typing = false;
      this.bodyText.setText(this.fullLine); this.indicator.setAlpha(1); return;
    }
    this.lineIndex++;
    if (this.lineIndex >= this.lines.length) this.closeDialogue(); else this.showLine();
  }

  private closeDialogue() {
    this.typeEvent?.remove(); this.typeEvent = undefined;
    this.typing = false; this.dialogueActive = false;
    this.dialogueLayer.setVisible(false);
    const done = this.onDone; this.onDone = undefined; done?.();
  }

  private toggleInventory() {
    if (this.inventoryOpen) {
      this.inventoryOpen = false; this.inventoryLayer.setVisible(false); return;
    }
    this.inventoryOpen = true;
    this.renderInventory();
    this.inventoryLayer.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.inventoryLayer, alpha: 1, duration: 140 });
  }

  private renderInventory() {
    this.inventoryLayer.removeAll(true);
    const dim = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x0d141d, 0.85).setOrigin(0, 0);
    const panel = this.panel(48, 36, 384, 198, 0.97);
    const title = this.add.text(VIEW_W / 2, 48, 'ALFORJA', this.style(11, UI.gold, FONT_PIXEL)).setOrigin(0.5);
    const close = this.add.text(418, 48, '[I]', this.style(14, UI.dim)).setOrigin(1, 0);
    this.inventoryLayer.add([dim, panel, title, close]);
    let y = 78;
    if (gameState.inventory.length === 0) {
      this.inventoryLayer.add(this.add.text(68, y, 'Aún no llevas nada. Pero los baúles de la ciudad', this.style(16, UI.dim)));
      this.inventoryLayer.add(this.add.text(68, y + 20, 'están llenos de cosas bonitas…', this.style(16, UI.dim)));
      y += 44;
    } else {
      for (const item of gameState.inventory) {
        const dot = this.add.graphics(); dot.fillStyle(0xffc26a, 1); dot.fillCircle(72, y + 8, 4);
        this.inventoryLayer.add(dot);
        this.inventoryLayer.add(this.add.text(86, y, item, this.style(18, UI.text)));
        y += 26;
      }
    }
    if (gameState.inventory.includes('Diario de Luca')) {
      this.inventoryLayer.add(this.add.text(68, y + 2, '[ENTER] Abrir el diario', this.style(15, UI.gold)));
    }
    const stats = this.add.text(68, 196,
      `Monedas: ${gameState.coins} · Casas visitadas: ${gameState.visited.size}/12 · Baúles: ${gameState.openedChests.size}/6`,
      this.style(15, UI.gold));
    this.inventoryLayer.add(stats);
  }

  update() {
    const k = this.keys;
    if (!k) return;
    const enter = Phaser.Input.Keyboard.JustDown(k.enter);
    const space = Phaser.Input.Keyboard.JustDown(k.space);
    const interact = Phaser.Input.Keyboard.JustDown(k.interact) || Phaser.Input.Keyboard.JustDown(k.interact2);
    const journal = Phaser.Input.Keyboard.JustDown(k.journal);
    const escape = Phaser.Input.Keyboard.JustDown(k.escape);
    const mute = Phaser.Input.Keyboard.JustDown(k.mute);
    const touchInteract = this.touch.interact;

    if (mute) {
      const m = sfx.toggleMute();
      this.showToast({ title: 'SONIDO', text: m ? 'Silencio activado.' : 'Sonido activado.', tone: 'neutral' });
    }
    if (this.titleVisible) {
      if (enter || space || touchInteract) this.beginPlay();
      return;
    }
    // Dialogue must stay advanceable while introPlaying is set (the wake-up
    // acts keep it true until the last one ends) — so check dialogue first,
    // and only then block the other shortcuts during the cinematic.
    if (this.dialogueActive) {
      const touchEdge = this.touch.interact && !this.prevTouchInteract;
      if (interact || enter || space || touchEdge) this.advanceDialogue();
      this.prevTouchInteract = this.touch.interact;
      return;
    }
    this.prevTouchInteract = this.touch.interact;
    // Diary captures the keyboard (typing notes); touch tap closes it.
    if (this.diaryOpen) {
      if (this.touch.interact) this.closeDiary();
      return;
    }
    // Opening cinematic owns the screen: no inventory shortcut meanwhile.
    if (gameState.introPlaying) return;
    if (this.inventoryOpen) {
      if (enter && gameState.inventory.includes('Diario de Luca')) { this.openDiary(); return; }
      if (journal || escape) this.toggleInventory();
      return;
    }
    if (journal) this.toggleInventory();
    // Touch-interact button also advances dialogue / starts from title handled above;
    // in play it is consumed by LivingScene.updateCommon.
    if (this.touch.interact && !this.dialogueActive) {
      // LivingScene reads it; nothing here.
    }
  }
}
