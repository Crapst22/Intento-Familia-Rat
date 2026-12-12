import Phaser from 'phaser';
import { FONT_BODY, VIEW_H, VIEW_W } from '../game/constants';
import { sfx } from '../game/audio';

const DATE_LINE = 'Córdoba, 20 de junio de 2025\nDía de la Bandera – 3:28 AM';
/** Grace period after the title ENTER so that same press can't skip. */
const SKIP_AFTER_MS = 1000;

/**
 * Opening cinematic, played between the title screen and waking up at home:
 * black screen + snowstorm audio, the date fades in and out, a crossfade
 * reveals the frosty bedroom window, a slow ~5 s zoom settles on the beds
 * inside — then something bangs against the glass and we cut to the house,
 * where the hero wakes (InteriorScene start dialogue).
 *
 * This scene is created paused under the title screen (the ENTER press that
 * dismisses the title is the user gesture that unlocks WebAudio). UIScene
 * resumes it; the timeline only starts on RESUME.
 */
export class IntroScene extends Phaser.Scene {
  private winImg!: Phaser.GameObjects.Image;
  private dateText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private flash!: Phaser.GameObjects.Rectangle;
  private snow!: Phaser.GameObjects.Particles.ParticleEmitter;
  // NB: -1 sentinel — the scene clock is still 0 when a paused scene resumes,
  // so 0 must never mean "not resumed yet" (that bug disabled skipping).
  private resumedAt = -1;
  private finished = false;
  private onDomKeyDown = (e: KeyboardEvent) => {
    if (this.finished || this.resumedAt < 0 || e.repeat) return;
    if (this.time.now - this.resumedAt < SKIP_AFTER_MS) return;
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' || e.code === 'Escape') {
      this.skip();
    }
  };
  private skipKey!: Phaser.Input.Keyboard.Key;
  private skipKey2!: Phaser.Input.Keyboard.Key;
  private skipKey3!: Phaser.Input.Keyboard.Key;

  constructor() { super('IntroScene'); }

  create() {
    this.finished = false;
    this.resumedAt = -1;
    const cam = this.cameras.main;
    cam.setBackgroundColor('#000000');

    // The window seen from outside in the storm (refs/Intro.jpeg → public/).
    const cover = Math.max(VIEW_W / this.textures.get('intro-window').get(0).width, VIEW_H / this.textures.get('intro-window').get(0).height);
    this.winImg = this.add.image(VIEW_W / 2, VIEW_H / 2, 'intro-window')
      .setScale(cover)
      .setAlpha(0)
      .setDepth(1);

    // Blowing snow drifting across the window while it is on screen.
    this.snow = this.add.particles(0, 0, 'snowflake', {
      x: { min: -20, max: VIEW_W },
      y: { min: -10, max: VIEW_H },
      speedX: { min: 90, max: 230 },
      speedY: { min: 25, max: 85 },
      lifespan: { min: 1600, max: 3200 },
      quantity: 1,
      frequency: 85,
      scale: { min: 0.5, max: 1.15 },
      alpha: { min: 0.45, max: 0.95 },
      tint: 0xdfeaf5,
      emitting: false,
    }).setDepth(5);

    // Fade-in date card, over pure black.
    this.dateText = this.add.text(VIEW_W / 2, VIEW_H / 2 - 14, DATE_LINE, {
      fontFamily: FONT_BODY,
      fontSize: '23px',
      color: '#e8eef5',
      align: 'center',
      lineSpacing: 5,
      wordWrap: { width: 400 },
    }).setOrigin(0.5).setAlpha(0).setDepth(10)
      .setShadow(1, 2, '#000000', 2);

    // Brief frost flash on the bang.
    this.flash = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0xeaf4ff, 0)
      .setOrigin(0, 0).setDepth(8);

    this.hintText = this.add.text(VIEW_W - 10, VIEW_H - 8, 'ENTER para saltar', {
      fontFamily: FONT_BODY, fontSize: '14px', color: '#8fa3b8',
    }).setOrigin(1, 1).setAlpha(0).setDepth(15);

    const kb = this.input.keyboard;
    if (kb) {
      const add = (code: number) => kb.addKey(code);
      this.skipKey = add(Phaser.Input.Keyboard.KeyCodes.ENTER);
      this.skipKey2 = add(Phaser.Input.Keyboard.KeyCodes.ESC);
      this.skipKey3 = add(Phaser.Input.Keyboard.KeyCodes.SPACE);
      kb.addCapture(['ENTER', 'SPACE', 'ESC']);
    }

    this.input.on('pointerdown', () => {
      if (!this.finished && this.resumedAt >= 0 && this.time.now - this.resumedAt >= SKIP_AFTER_MS) this.skip();
    });

    // Direct DOM listener as a belt-and-braces skip path alongside Phaser keys.
    window.addEventListener('keydown', this.onDomKeyDown);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.onDomKeyDown);
    });

    this.events.once(Phaser.Scenes.Events.RESUME, () => this.beginTimeline());

    // Title screen (UIScene) sits on top of the black screen and waits for
    // ENTER; dismissing it resumes this scene and starts the cinematic.
    this.scene.launch('UIScene');
    this.scene.pause();
  }

  private beginTimeline() {
    if (this.finished) return;
    this.resumedAt = this.time.now;
    sfx.startSnowStorm();

    const cover = this.winImg.scale;
    const zoomedScale = cover * 1.62;

    // 1) Date card fades in over black, holds, then dissolves away.
    this.tweens.add({ targets: this.dateText, alpha: 1, duration: 1400, delay: 500, ease: 'Sine.inOut' });
    this.tweens.add({ targets: this.hintText, alpha: 0.6, duration: 800, delay: 1100 });
    this.time.delayedCall(3700, () => {
      this.tweens.add({ targets: this.dateText, alpha: 0, duration: 1100, ease: 'Sine.inOut' });
    });

    // 2) Crossfade into the window; the slow 5 s zoom starts just after and
    //    settles toward the beds you can glimpse inside the dark glass.
    this.time.delayedCall(4300, () => {
      this.snow.start();
      this.tweens.add({ targets: this.winImg, alpha: 1, duration: 1800, ease: 'Sine.inOut' });
      this.tweens.add({
        targets: this.winImg,
        scale: zoomedScale,
        y: VIEW_H / 2 - 28,
        duration: 5000,
        delay: 500,
        ease: 'Sine.inOut',
      });
    });

    // 3) Something hits the window. Storm dies away under the ringing blow.
    this.time.delayedCall(9800, () => this.bang());

    // 4) Hold a beat in the sudden quiet, fade to black, hand over to home.
    this.time.delayedCall(10900, () => {
      this.tweens.add({ targets: this.hintText, alpha: 0, duration: 300 });
      this.cameras.main.fadeOut(900, 0, 0, 0);
    });
    this.time.delayedCall(11800, () => this.finish());
  }

  private bang() {
    sfx.windowBang();
    sfx.stopSnowStorm(1.3);
    this.cameras.main.shake(320, 0.007);
    this.tweens.add({ targets: this.flash, alpha: 0.16, duration: 60, yoyo: true, hold: 40 });
    const baseX = this.winImg.x;
    const baseY = this.winImg.y;
    this.tweens.add({
      targets: this.winImg,
      x: baseX + 3,
      y: baseY + 2,
      duration: 45,
      yoyo: true,
      repeat: 5,
      ease: 'Sine.inOut',
      onComplete: () => this.winImg.setPosition(baseX, baseY),
    });
  }

  private finish() {
    if (this.finished) return;
    this.finished = true;
    window.removeEventListener('keydown', this.onDomKeyDown);
    sfx.stopSnowStorm(0.4);
    // InteriorScene (mode 'start') notices the cinematic already played and
    // wakes the hero itself; introPlaying stays true until its dialogue.
    this.scene.start('InteriorScene', { buildingId: 'home', mode: 'start' });
    this.scene.stop();
  }

  private skip() {
    this.time.removeAllEvents();
    this.tweens.killAll();
    this.snow?.stop();
    this.finish();
  }

  update() {
    if (this.finished || this.resumedAt < 0) return;
    // Ignore the very ENTER press that dismissed the title (same gesture).
    if (this.time.now - this.resumedAt < SKIP_AFTER_MS) return;
    const keySkip = Phaser.Input.Keyboard.JustDown(this.skipKey)
      || Phaser.Input.Keyboard.JustDown(this.skipKey2)
      || Phaser.Input.Keyboard.JustDown(this.skipKey3);
    if (keySkip) this.skip();
  }
}
