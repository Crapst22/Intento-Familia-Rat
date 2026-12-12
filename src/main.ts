import Phaser from 'phaser';
import '@fontsource/press-start-2p/400.css';
import '@fontsource/vt323/400.css';
import { VIEW_W, VIEW_H } from './game/constants';
import { gameState } from './game/state';
import { BootScene } from './scenes/BootScene';
import { IntroScene } from './scenes/IntroScene';
import { WorldScene } from './scenes/WorldScene';
import { InteriorScene } from './scenes/InteriorScene';
import { UIScene } from './scenes/UIScene';

async function boot() {
  // Make sure the pixel fonts are ready before any Text object measures them.
  try {
    await Promise.all([
      document.fonts.load('10px "Press Start 2P"'),
      document.fonts.load('16px "VT323"'),
    ]);
    await document.fonts.ready;
  } catch {
    // Font loading is best-effort; the game still runs with fallbacks.
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: VIEW_W,
    height: VIEW_H,
    backgroundColor: '#12160f',
    pixelArt: true,
    roundPixels: true,
    disableContextMenu: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [BootScene, IntroScene, WorldScene, InteriorScene, UIScene],
  });

  // Handy for debugging in the browser console (and automated smoke tests).
  const debugWindow = window as unknown as { __game: Phaser.Game; __state: typeof gameState };
  debugWindow.__game = game;
  debugWindow.__state = gameState;
}

void boot();

// Browsers only allow audio after a real user gesture; resume the synth then.
const resumeAudio = () => {
  import('./game/audio').then(({ sfx }) => sfx.unlock()).catch(() => {});
};
window.addEventListener('pointerdown', resumeAudio, { once: true });
window.addEventListener('keydown', resumeAudio, { once: true });
