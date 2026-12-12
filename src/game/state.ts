import Phaser from 'phaser';

export class GameState {
  started = false;
  /** Opening cinematic has been handed off (title → IntroScene). */
  introPlayed = false;
  /** Cinematic is on screen right now: block gameplay input/UI shortcuts. */
  introPlaying = false;
  wokeUp = false;
  /** Luca starts in pyjamas; true once he puts on the school uniform. */
  wearingUniform = false;
  running = false;
  inventory: string[] = [];
  openedChests = new Set<string>();
  talked = new Set<string>();
  talkCounts: Record<string, number> = {};
  visited = new Set<string>();
  coins = 0;
  /** Luca's diary notes (the first ones are already written in it). */
  notes: string[] = [
    '3:28 AM. Mamá nos despertó. Algo grave pasará en Córdoba.',
    'Tren directo a la Patagonia. 30 minutos.',
    'Sin mostrar el documento. Viaje escolar.',
    'No mirar atrás. Pase lo que pase.',
  ];

  reset() {
    this.started = false;
    this.introPlayed = false;
    this.introPlaying = false;
    this.wokeUp = false;
    this.wearingUniform = false;
    this.running = false;
    this.inventory = [];
    this.openedChests.clear();
    this.talked.clear();
    this.talkCounts = {};
    this.visited.clear();
    this.coins = 0;
    this.notes = [
      '3:28 AM. Mamá nos despertó. Algo grave pasará en Córdoba.',
      'Tren directo a la Patagonia. 30 minutos.',
      'Sin mostrar el documento. Viaje escolar.',
      'No mirar atrás. Pase lo que pase.',
    ];
  }

  addItem(name: string) {
    this.inventory.push(name);
  }

  get objective(): string {
    if (!this.wokeUp) return 'Despierta…';
    const total = 12;
    return `Explora la ciudad · Casas ${this.visited.size}/${total} · Baúles ${this.openedChests.size}/6`;
  }
}

export const gameState = new GameState();
export const events = new Phaser.Events.EventEmitter();

export const EV = {
  hud: 'hud',
  toast: 'toast',
  zone: 'zone',
  start: 'game-start',
} as const;

export interface ToastPayload {
  title?: string;
  text: string;
  tone?: 'warm' | 'neutral';
}

export interface ZonePayload {
  name: string;
  subtitle: string;
}
