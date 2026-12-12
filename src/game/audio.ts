// Minimal WebAudio synth: tiny GBA-flavoured UI and world feedback, no assets.
class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private stormNodes: {
    sources: AudioScheduledSourceNode[];
    windGain: GainNode;
    whistleGain: GainNode;
  } | null = null;
  muted = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  unlock() {
    this.ensure();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.16;
    return this.muted;
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slide = 0, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** Shared 2 s white-noise buffer (storm bed, knocks). */
  private noise(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuf) {
      this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return this.noiseBuf;
  }

  /**
   * Looping snow-storm bed: low-passed noise whose level and cutoff breathe
   * with slow LFOs, plus a faint high whistle. Fades in gently; call
   * stopSnowStorm() to let it die away. Silent/no-op without a user gesture.
   */
  startSnowStorm() {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.stormNodes) return;
    const t0 = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noise(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.0001, t0);
    windGain.gain.exponentialRampToValueAtTime(0.34, t0 + 3.2);

    // Gusts: slow LFOs swell the volume and open the filter.
    const lfoGain = ctx.createOscillator();
    lfoGain.type = 'sine'; lfoGain.frequency.value = 0.07;
    const lfoGainAmt = ctx.createGain(); lfoGainAmt.gain.value = 0.13;
    lfoGain.connect(lfoGainAmt); lfoGainAmt.connect(windGain.gain);

    const lfoFilter = ctx.createOscillator();
    lfoFilter.type = 'sine'; lfoFilter.frequency.value = 0.11;
    const lfoFilterAmt = ctx.createGain(); lfoFilterAmt.gain.value = 170;
    lfoFilter.connect(lfoFilterAmt); lfoFilterAmt.connect(filter.frequency);

    // Thin whistle riding on top of the gusts.
    const whistleSrc = ctx.createBufferSource();
    whistleSrc.buffer = this.noise(ctx);
    whistleSrc.loop = true;
    whistleSrc.playbackRate.value = 0.7;
    const whistleFilter = ctx.createBiquadFilter();
    whistleFilter.type = 'bandpass';
    whistleFilter.frequency.value = 850;
    whistleFilter.Q.value = 9;
    const whistleGain = ctx.createGain();
    whistleGain.gain.value = 0.014;
    const lfoWhistle = ctx.createOscillator();
    lfoWhistle.type = 'sine'; lfoWhistle.frequency.value = 0.05;
    const lfoWhistleAmt = ctx.createGain(); lfoWhistleAmt.gain.value = 320;
    lfoWhistle.connect(lfoWhistleAmt); lfoWhistleAmt.connect(whistleFilter.frequency);

    src.connect(filter); filter.connect(windGain); windGain.connect(this.master);
    whistleSrc.connect(whistleFilter); whistleFilter.connect(whistleGain); whistleGain.connect(this.master);

    src.start(t0); whistleSrc.start(t0);
    lfoGain.start(t0); lfoFilter.start(t0); lfoWhistle.start(t0);
    this.stormNodes = {
      sources: [src, whistleSrc, lfoGain, lfoFilter, lfoWhistle],
      windGain,
      whistleGain,
    };
  }

  /** Fade the storm bed out over `fade` seconds and stop its nodes. */
  stopSnowStorm(fade = 1.2) {
    const ctx = this.ctx;
    const storm = this.stormNodes;
    if (!ctx || !storm) return;
    this.stormNodes = null;
    const t0 = ctx.currentTime;
    const stopAt = t0 + fade + 0.35;
    storm.windGain.gain.cancelScheduledValues(t0);
    storm.windGain.gain.setTargetAtTime(0.0001, t0, Math.max(0.05, fade / 3));
    storm.whistleGain.gain.setTargetAtTime(0.0001, t0, Math.max(0.05, fade / 3));
    for (const node of storm.sources) {
      try { node.stop(stopAt); } catch { /* already stopped */ }
    }
  }

  /** A heavy blow against the window: deep thump, wood rattle, frosty crackle. */
  windowBang() {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime;
    const master = this.master;

    // Body of the blow: low sine that drops away fast.
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(74, t0);
    thump.frequency.exponentialRampToValueAtTime(36, t0 + 0.32);
    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.95, t0);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
    thump.connect(thumpGain); thumpGain.connect(master);
    thump.start(t0); thump.stop(t0 + 0.45);

    // Wood knock: short band-passed noise burst.
    const knock = ctx.createBufferSource();
    knock.buffer = this.noise(ctx);
    const knockFilter = ctx.createBiquadFilter();
    knockFilter.type = 'bandpass'; knockFilter.frequency.value = 330; knockFilter.Q.value = 1.2;
    const knockGain = ctx.createGain();
    knockGain.gain.setValueAtTime(0.85, t0);
    knockGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
    knock.connect(knockFilter); knockFilter.connect(knockGain); knockGain.connect(master);
    knock.start(t0); knock.stop(t0 + 0.12);

    // Frame rattle and frost crackle right after the impact.
    [180, 255, 165].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle'; osc.frequency.value = freq;
      const g = ctx.createGain();
      const start = t0 + 0.04 + i * 0.045;
      g.gain.setValueAtTime(0.22 - i * 0.05, start);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.06);
      osc.connect(g); g.connect(master);
      osc.start(start); osc.stop(start + 0.08);
    });
    const crackle = ctx.createBufferSource();
    crackle.buffer = this.noise(ctx);
    const crackleFilter = ctx.createBiquadFilter();
    crackleFilter.type = 'highpass'; crackleFilter.frequency.value = 2600;
    const crackleGain = ctx.createGain();
    crackleGain.gain.setValueAtTime(0.1, t0 + 0.02);
    crackleGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
    crackle.connect(crackleFilter); crackleFilter.connect(crackleGain); crackleGain.connect(master);
    crackle.start(t0 + 0.02); crackle.stop(t0 + 0.25);

    // Softer second settling knock, as if something shifted outside.
    const t1 = t0 + 0.26;
    const thump2 = ctx.createOscillator();
    thump2.type = 'sine';
    thump2.frequency.setValueAtTime(62, t1);
    thump2.frequency.exponentialRampToValueAtTime(40, t1 + 0.18);
    const thump2Gain = ctx.createGain();
    thump2Gain.gain.setValueAtTime(0.32, t1);
    thump2Gain.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.24);
    thump2.connect(thump2Gain); thump2Gain.connect(master);
    thump2.start(t1); thump2.stop(t1 + 0.28);
  }

  /** Light-switch click with a short electrical buzz/flicker. */
  lightSwitch() {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime;
    const click = (at: number, gainPeak: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass'; filter.frequency.value = 1900; filter.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gainPeak, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.035);
      src.connect(filter); filter.connect(g); g.connect(this.master!);
      src.start(at); src.stop(at + 0.05);
    };
    click(t0, 0.55);
    click(t0 + 0.13, 0.4);
    click(t0 + 0.24, 0.5);
    // Brief mains hum while the bulb struggles awake.
    const hum = ctx.createOscillator();
    hum.type = 'sawtooth'; hum.frequency.value = 100;
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass'; humFilter.frequency.value = 500;
    const humGain = ctx.createGain();
    humGain.gain.setValueAtTime(0.0001, t0);
    humGain.gain.exponentialRampToValueAtTime(0.045, t0 + 0.05);
    humGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
    hum.connect(humFilter); humFilter.connect(humGain); humGain.connect(this.master);
    hum.start(t0); hum.stop(t0 + 0.4);
  }

  blip() {
    this.tone(520 + Math.random() * 60, 0.035, 'square', 0.25);
  }

  attack() {
    this.tone(220, 0.09, 'triangle', 0.35, -90);
    this.tone(150, 0.05, 'square', 0.12, -40, 0.02);
  }

  hit() {
    this.tone(120, 0.08, 'square', 0.25, -40);
  }

  burn() {
    this.tone(320, 0.5, 'sawtooth', 0.12, -220);
    this.tone(180, 0.3, 'triangle', 0.14, -80, 0.05);
  }

  toggleWarm() {
    this.tone(392, 0.18, 'sine', 0.3, 120);
    this.tone(587, 0.22, 'sine', 0.2, 60, 0.05);
  }

  toggleSpectral() {
    this.tone(523, 0.2, 'sine', 0.28, -160);
    this.tone(392, 0.24, 'triangle', 0.18, -80, 0.06);
  }

  torch() {
    this.tone(440, 0.12, 'triangle', 0.3, 160);
    this.tone(660, 0.18, 'sine', 0.18, 80, 0.06);
  }

  pickup() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, 'square', 0.16, 0, i * 0.06));
  }

  solve() {
    [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.14, 0, i * 0.09));
  }

  whip() {
    this.tone(800, 0.22, 'sawtooth', 0.1, -600);
    this.tone(200, 0.12, 'triangle', 0.18, 60, 0.04);
  }

  hurt() {
    this.tone(220, 0.2, 'square', 0.3, -120);
    this.tone(110, 0.3, 'sawtooth', 0.18, -40, 0.05);
  }

  open() {
    this.tone(140, 0.45, 'sawtooth', 0.16, -60);
    this.tone(349, 0.3, 'sine', 0.2, 60, 0.2);
    this.tone(523, 0.4, 'sine', 0.16, 40, 0.35);
  }

  splash() {
    this.tone(300, 0.3, 'sine', 0.2, -220);
  }

  shard() {
    this.tone(880, 0.08, 'square', 0.16, 120);
    this.tone(1175, 0.1, 'sine', 0.12, 80, 0.04);
  }

  breakProp() {
    this.tone(180, 0.12, 'square', 0.22, -80);
    this.tone(90, 0.16, 'sawtooth', 0.16, -30, 0.02);
    this.tone(420, 0.07, 'triangle', 0.1, -140, 0.03);
  }

  enemyDown() {
    this.tone(300, 0.16, 'square', 0.18, -160);
    this.tone(150, 0.24, 'sawtooth', 0.14, -70, 0.04);
    this.tone(660, 0.12, 'sine', 0.12, 140, 0.1);
  }

  heal() {
    [523, 659, 784].forEach((f, i) => this.tone(f, 0.18, 'sine', 0.16, 0, i * 0.07));
  }
}

export const sfx = new Sfx();
