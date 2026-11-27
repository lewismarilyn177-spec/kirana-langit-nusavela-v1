// WebAudio soundscape: layered engine drone, wind, ring chimes, landing chord and crash thud.
export class AudioDeck {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.enabled = false;
  }

  /** The AudioContext must start from a user gesture; call once from the first key or click. */
  unlock() {
    if (this.enabled) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 700;
    this.engineGain.connect(this.engineFilter).connect(this.master);
    for (const [type, detune] of [['sawtooth', 0], ['square', 14]]) {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = 62 + detune;
      osc.connect(this.engineGain);
      osc.start();
      if (!this.oscs) this.oscs = [];
      this.oscs.push(osc);
    }
    // Wind: looped noise through a bandpass, scaled with airspeed.
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    this.noise = this.ctx.createBufferSource();
    this.noise.buffer = buffer;
    this.noise.loop = true;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 480;
    this.noise.connect(windFilter).connect(this.windGain).connect(this.master);
    this.noise.start();
    this.enabled = true;
  }

  /** Blend the continuous layers with the current flight state. */
  ambience(speed, throttle, stalled) {
    if (!this.enabled || this.muted) return;
    const f = 58 + throttle * 90 + speed * 0.5;
    for (let i = 0; i < this.oscs.length; i += 1) {
      this.oscs[i].frequency.setTargetAtTime(f + i * 12, this.ctx.currentTime, 0.08);
    }
    this.engineGain.gain.setTargetAtTime(0.16 + throttle * 0.12, this.ctx.currentTime, 0.1);
    this.windGain.gain.setTargetAtTime(stalled ? 0.12 : Math.min(0.14, speed / 900), this.ctx.currentTime, 0.2);
  }

  blip(freq, dur, type, gain) {
    if (!this.enabled || this.muted) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.value = freq;
    env.gain.setValueAtTime(gain || 0.3, this.ctx.currentTime);
    env.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    osc.connect(env).connect(this.master);
    osc.start();
    osc.stop(this.ctx.currentTime + dur);
  }

  ringPass() { this.blip(880, 0.3); this.blip(1320, 0.35); setTimeout(() => this.blip(1760, 0.4), 90); }

  rescue() { for (let i = 0; i < 3; i += 1) setTimeout(() => this.blip(660 + i * 220, 0.28), i * 130); }

  touchdown() { this.blip(320, 0.5, 'sine', 0.4); setTimeout(() => this.blip(440, 0.6, 'sine', 0.3), 160); }

  crash() {
    this.blip(90, 0.8, 'square', 0.5);
    this.blip(52, 1.1, 'sawtooth', 0.4);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
