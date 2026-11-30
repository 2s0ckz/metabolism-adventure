// Fully procedural sound design with the Web Audio API: no audio files.
// Ambient wind, birdsong, water, footsteps, UI and mission cues, and a soft
// generative music bed. Everything hangs off one AudioContext created on the
// first user gesture (browsers require that).

const PREF_KEY = 'metabolism-adventure.sound';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = (() => { try { return localStorage.getItem(PREF_KEY) !== 'off'; } catch { return true; } })();
    this.started = false;
    this.stepTimer = 0;
    this.birdTimer = 2;
    this.chordIndex = 0;
    this.chordTimer = 0;
    this.listeners = [];
  }

  /** Call on a user gesture. Safe to call repeatedly. */
  start() {
    if (this.started) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.started = true;
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.enabled ? 1 : 0;
    this.compressor = c.createDynamicsCompressor();
    this.compressor.threshold.value = -18;
    this.compressor.ratio.value = 4;
    this.master.connect(this.compressor).connect(c.destination);

    this.buses = {};
    for (const [name, vol] of [['ambient', 0.5], ['sfx', 0.8], ['music', 0.32], ['steps', 0.5]]) {
      const g = c.createGain(); g.gain.value = vol; g.connect(this.master); this.buses[name] = g;
    }
    this.noiseBuffer = this.makeNoise(2);
    this.setupAmbient();
    this.setupMusic();
  }

  setEnabled(on) {
    this.enabled = on;
    try { localStorage.setItem(PREF_KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
    if (this.master) this.master.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.05);
    for (const fn of this.listeners) fn(on);
  }
  toggle() { this.setEnabled(!this.enabled); return this.enabled; }
  onChange(fn) { this.listeners.push(fn); }

  // ---------------------------------------------------------------- helpers
  makeNoise(seconds) {
    const c = this.ctx;
    const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;   // brown-ish noise
      d[i] = last * 3.5;
    }
    return buf;
  }

  noiseSource(loop = true) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuffer;
    s.loop = loop;
    return s;
  }

  env(gain, t, attack, hold, release, peak = 1) {
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + attack);
    gain.gain.setValueAtTime(peak, t + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  }

  tone({ freq, type = 'sine', attack = 0.01, hold = 0.05, release = 0.3, peak = 0.3, bus = 'sfx', detune = 0, slideTo = null, slideTime = 0.1, filter = null }) {
    if (!this.started) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator();
    o.type = type; o.frequency.value = freq; o.detune.value = detune;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + slideTime);
    const g = c.createGain();
    this.env(g, t, attack, hold, release, peak);
    let node = o;
    if (filter) { const f = c.createBiquadFilter(); f.type = filter.type || 'lowpass'; f.frequency.value = filter.freq; f.Q.value = filter.q || 1; o.connect(f); node = f; }
    node.connect(g).connect(this.buses[bus]);
    o.start(t); o.stop(t + attack + hold + release + 0.05);
  }

  // ---------------------------------------------------------------- ambient
  setupAmbient() {
    const c = this.ctx;
    // wind: brown noise through a slowly wandering low-pass
    const wind = this.noiseSource();
    const wf = c.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 420; wf.Q.value = 0.6;
    const wg = c.createGain(); wg.gain.value = 0.22;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = c.createGain(); lfoG.gain.value = 180;
    lfo.connect(lfoG).connect(wf.frequency);
    const lfo2 = c.createOscillator(); lfo2.frequency.value = 0.045;
    const lfo2G = c.createGain(); lfo2G.gain.value = 0.08;
    lfo2.connect(lfo2G).connect(wg.gain);
    wind.connect(wf).connect(wg).connect(this.buses.ambient);
    wind.start(); lfo.start(); lfo2.start();

    // water: band-passed noise, gain driven by distance to the lake / fountain
    const water = this.noiseSource();
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.5;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500;
    this.waterGain = c.createGain(); this.waterGain.gain.value = 0;
    const wl = c.createOscillator(); wl.frequency.value = 0.35;
    const wlG = c.createGain(); wlG.gain.value = 0.3;
    wl.connect(wlG).connect(bp.Q);
    water.connect(hp).connect(bp).connect(this.waterGain).connect(this.buses.ambient);
    water.start(); wl.start();

    // fire crackle for the furnace: short random noise bursts, distance-driven
    this.fireGain = c.createGain(); this.fireGain.gain.value = 0;
    const fire = this.noiseSource();
    const ff = c.createBiquadFilter(); ff.type = 'lowpass'; ff.frequency.value = 900;
    fire.connect(ff).connect(this.fireGain).connect(this.buses.ambient);
    fire.start();
  }

  bird() {
    const c = this.ctx, t = c.currentTime;
    const base = 1800 + Math.random() * 1800;
    const notes = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < notes; i++) {
      const o = c.createOscillator(); o.type = 'sine';
      const g = c.createGain();
      const st = t + i * (0.09 + Math.random() * 0.08);
      const f0 = base * (0.9 + Math.random() * 0.3);
      o.frequency.setValueAtTime(f0, st);
      o.frequency.exponentialRampToValueAtTime(f0 * (Math.random() < 0.5 ? 1.35 : 0.75), st + 0.07);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(0.045, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.1);
      const pan = c.createStereoPanner ? c.createStereoPanner() : null;
      if (pan) { pan.pan.value = Math.random() * 2 - 1; o.connect(g).connect(pan).connect(this.buses.ambient); }
      else o.connect(g).connect(this.buses.ambient);
      o.start(st); o.stop(st + 0.15);
    }
  }

  // ---------------------------------------------------------------- music bed
  setupMusic() {
    const c = this.ctx;
    // two beds: the valley's warm pad in C, and the roundabout's airy lydian bed an octave up
    this.beds = {
      valley: {
        chords: [
          [261.63, 329.63, 392.0, 493.88],   // Cmaj7
          [220.0, 261.63, 329.63, 392.0],    // Am7
          [174.61, 220.0, 261.63, 329.63],   // Fmaj7
          [196.0, 246.94, 293.66, 329.63]    // G6
        ],
        scale: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5],
        wave: 'triangle', filter: 650, level: 0.035, octave: 0.5, hold: [9, 3], pluckRate: 0.45, pluckRelease: 1.6, bell: false
      },
      cloud: {
        chords: [
          [349.23, 440.0, 523.25, 659.25, 783.99],   // Fmaj9 (lydian colour over the C bed)
          [392.0, 493.88, 587.33, 739.99],           // Gmaj7
          [440.0, 523.25, 659.25, 783.99, 987.77],   // Am9
          [329.63, 415.3, 493.88, 622.25]            // Emaj7, a lift before it comes round again
        ],
        scale: [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.5, 1479.98],
        wave: 'sine', filter: 1400, level: 0.03, octave: 1, hold: [13, 4], pluckRate: 0.28, pluckRelease: 3.2, bell: true
      }
    };
    this.zone = 'valley';
    this.padFilter = c.createBiquadFilter(); this.padFilter.type = 'lowpass'; this.padFilter.frequency.value = 650; this.padFilter.Q.value = 0.7;
    this.padFilter.connect(this.buses.music);
    this.padVoices = [];
    this.chordIndex = 0;
    this.playChord(0);
  }

  get bed() { return this.beds[this.zone] || this.beds.valley; }

  /** Switch the music bed ('valley' | 'cloud'); the current chord fades into the new bed's first chord. */
  setZone(zone) {
    if (!this.beds || zone === this.zone) return;
    this.zone = zone;
    if (!this.started) return;
    this.padFilter.frequency.setTargetAtTime(this.bed.filter, this.ctx.currentTime, 2.5);
    this.chordIndex = 0;
    this.playChord(0);
    this.chordTimer = this.bed.hold[0];
    if (zone === 'cloud') {
      // a soft rising shimmer as you step out over the clouds
      [587.33, 739.99, 880.0, 1174.66].forEach((f, i) => this.tone({ freq: f, type: 'sine', attack: 0.4 + i * 0.35, hold: 0.3, release: 2.5, peak: 0.05, bus: 'music' }));
    }
  }

  playChord(idx) {
    const c = this.ctx, t = c.currentTime;
    const bed = this.bed;
    for (const v of this.padVoices) { v.g.gain.setTargetAtTime(0.0001, t, 1.6); v.o.stop(t + 6); }
    this.padVoices = [];
    for (const f of bed.chords[idx % bed.chords.length]) {
      for (const det of [-6, 6]) {
        const o = c.createOscillator(); o.type = bed.wave; o.frequency.value = f * bed.octave; o.detune.value = det;
        const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.setTargetAtTime(bed.level, t, 2.0);
        o.connect(g).connect(this.padFilter); o.start(t);
        this.padVoices.push({ o, g });
      }
    }
  }

  pluck() {
    const bed = this.bed;
    const f = bed.scale[Math.floor(Math.random() * bed.scale.length)];
    this.tone({ freq: f, type: 'sine', attack: 0.005, hold: 0.02, release: bed.pluckRelease, peak: 0.05, bus: 'music' });
    this.tone({ freq: f * 2, type: 'sine', attack: 0.005, hold: 0.01, release: bed.pluckRelease * 0.5, peak: 0.012, bus: 'music' });
    // the cloud bed's plucks ring like little bells: a quiet inharmonic partial on top
    if (bed.bell) this.tone({ freq: f * 2.76, type: 'sine', attack: 0.004, hold: 0.01, release: bed.pluckRelease * 0.6, peak: 0.008, bus: 'music' });
  }

  // ---------------------------------------------------------------- sfx
  footstep(running) {
    if (!this.started) return;
    const c = this.ctx, t = c.currentTime;
    const s = this.noiseSource(false);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700 + Math.random() * 500; f.Q.value = 0.8;
    const g = c.createGain();
    this.env(g, t, 0.004, 0.01, running ? 0.09 : 0.12, running ? 0.6 : 0.4);
    s.connect(f).connect(g).connect(this.buses.steps);
    s.start(t); s.stop(t + 0.25);
  }

  play(name) {
    if (!this.started) return;
    switch (name) {
      case 'ui': this.tone({ freq: 880, type: 'sine', hold: 0.02, release: 0.08, peak: 0.12 }); break;
      case 'open': this.tone({ freq: 523, type: 'triangle', hold: 0.03, release: 0.15, peak: 0.12 }); this.tone({ freq: 784, type: 'triangle', attack: 0.05, hold: 0.03, release: 0.2, peak: 0.1 }); break;
      case 'arrive':
        this.tone({ freq: 659, type: 'sine', hold: 0.05, release: 0.3, peak: 0.18 });
        this.tone({ freq: 988, type: 'sine', attack: 0.08, hold: 0.05, release: 0.45, peak: 0.14 });
        break;
      case 'wrong':
        this.tone({ freq: 220, type: 'sawtooth', hold: 0.12, release: 0.25, peak: 0.12, filter: { freq: 600 } });
        this.tone({ freq: 185, type: 'sawtooth', attack: 0.12, hold: 0.15, release: 0.3, peak: 0.1, filter: { freq: 500 } });
        break;
      case 'blocked':
        this.tone({ freq: 140, type: 'square', hold: 0.2, release: 0.3, peak: 0.08, filter: { freq: 400 } });
        break;
      case 'checkpoint':
        [523, 659, 784].forEach((f, i) => this.tone({ freq: f, type: 'sine', attack: 0.01 + i * 0.07, hold: 0.08, release: 0.6, peak: 0.14 }));
        break;
      case 'correct':
        [659, 880].forEach((f, i) => this.tone({ freq: f, type: 'triangle', attack: 0.01 + i * 0.09, hold: 0.06, release: 0.4, peak: 0.12 }));
        break;
      case 'incorrect':
        this.tone({ freq: 330, type: 'triangle', hold: 0.15, release: 0.3, peak: 0.1, slideTo: 262, slideTime: 0.25 });
        break;
      case 'complete':
        [523, 659, 784, 1047, 1319].forEach((f, i) => {
          this.tone({ freq: f, type: 'triangle', attack: 0.01 + i * 0.11, hold: 0.12, release: 1.2, peak: 0.16 });
          this.tone({ freq: f / 2, type: 'sine', attack: 0.01 + i * 0.11, hold: 0.12, release: 1.0, peak: 0.08 });
        });
        break;
      case 'start':
        [392, 523, 659].forEach((f, i) => this.tone({ freq: f, type: 'triangle', attack: 0.01 + i * 0.1, hold: 0.1, release: 0.6, peak: 0.13 }));
        break;
      case 'hint': this.tone({ freq: 1047, type: 'sine', hold: 0.04, release: 0.5, peak: 0.1 }); this.tone({ freq: 1319, type: 'sine', attack: 0.12, hold: 0.04, release: 0.5, peak: 0.08 }); break;
      case 'jump':
        this.tone({ freq: 300, type: 'triangle', hold: 0.04, release: 0.18, peak: 0.1, slideTo: 520, slideTime: 0.14, filter: { freq: 1800 } });
        break;
      case 'land':
        this.tone({ freq: 160, type: 'triangle', hold: 0.03, release: 0.12, peak: 0.09, filter: { freq: 700 } });
        break;
      case 'pickup':
        this.tone({ freq: 440, type: 'triangle', hold: 0.05, release: 0.25, peak: 0.14, slideTo: 880, slideTime: 0.12 });
        this.tone({ freq: 1320, type: 'sine', attack: 0.1, hold: 0.05, release: 0.4, peak: 0.08 });
        break;
      case 'gain':
        // a coin: two bright bell notes
        this.tone({ freq: 1319, type: 'sine', hold: 0.03, release: 0.35, peak: 0.1 });
        this.tone({ freq: 1760, type: 'sine', attack: 0.07, hold: 0.04, release: 0.5, peak: 0.08 });
        break;
      case 'spend':
        // a coin leaving: a soft falling note
        this.tone({ freq: 659, type: 'triangle', hold: 0.05, release: 0.3, peak: 0.08, slideTo: 440, slideTime: 0.2 });
        break;
      case 'transform':
        // a shimmer: quick rising arpeggio with a soft bell on top
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone({ freq: f, type: 'sine', attack: 0.005 + i * 0.045, hold: 0.03, release: 0.5, peak: 0.07 }));
        this.tone({ freq: 2093, type: 'sine', attack: 0.3, hold: 0.05, release: 0.9, peak: 0.05 });
        break;
      default: break;
    }
  }

  // ---------------------------------------------------------------- per frame
  update(dt, { speed = 0, running = false, waterDist = 999, fireDist = 999 } = {}) {
    if (!this.started || !this.enabled) return;
    const c = this.ctx, t = c.currentTime;
    // footsteps paced by speed
    if (speed > 0.5) {
      this.stepTimer -= dt * speed;
      if (this.stepTimer <= 0) { this.footstep(running); this.stepTimer = running ? 5.2 : 4.4; }
    } else this.stepTimer = 0.1;
    // birds (fewer and farther up in the clouds)
    this.birdTimer -= dt;
    if (this.birdTimer <= 0) { this.bird(); this.birdTimer = (this.zone === 'cloud' ? 9 : 2.5) + Math.random() * 7; }
    // water and fire proximity
    const w = Math.max(0, 1 - waterDist / 45);
    this.waterGain.gain.setTargetAtTime(w * w * 0.5, t, 0.3);
    const f = Math.max(0, 1 - fireDist / 30);
    this.fireGain.gain.setTargetAtTime(f * f * 0.25 * (0.6 + Math.random() * 0.8), t, 0.08);
    // music
    this.chordTimer -= dt;
    if (this.chordTimer <= 0) {
      this.chordIndex = (this.chordIndex + 1) % this.bed.chords.length;
      this.playChord(this.chordIndex);
      this.chordTimer = this.bed.hold[0] + Math.random() * this.bed.hold[1];
    }
    if (Math.random() < dt * this.bed.pluckRate) this.pluck();
  }
}

export const sound = new SoundEngine();
