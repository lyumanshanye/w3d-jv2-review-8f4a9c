const ISLAND_NOTES = [
  [261.63, 329.63, 392.0, 523.25],
  [293.66, 349.23, 440.0, 587.33],
  [329.63, 392.0, 493.88, 659.25],
  [349.23, 440.0, 523.25, 698.46],
  [392.0, 493.88, 587.33, 783.99],
  [440.0, 523.25, 659.25, 880.0],
];

export class GardenAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.reverb = null;
    this.enabled = false;
  }

  async setEnabled(enabled) {
    this.enabled = enabled;
    if (enabled) {
      await this.ensureContext();
      this.master.gain.setTargetAtTime(0.17, this.context.currentTime, 0.2);
      this.playWake();
    } else if (this.master && this.context) {
      this.master.gain.setTargetAtTime(0, this.context.currentTime, 0.12);
    }
    return this.enabled;
  }

  async ensureContext() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0;
      const compressor = this.context.createDynamicsCompressor();
      compressor.threshold.value = -20;
      compressor.knee.value = 20;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.25;
      this.reverb = this.context.createConvolver();
      this.reverb.buffer = this.createImpulse(2.8, 2.4);
      const wet = this.context.createGain();
      wet.gain.value = 0.42;
      this.master.connect(compressor);
      compressor.connect(this.context.destination);
      this.master.connect(this.reverb);
      this.reverb.connect(wet);
      wet.connect(compressor);
    }
    if (this.context.state === 'suspended') await this.context.resume();
  }

  createImpulse(seconds, decay) {
    const length = Math.floor(this.context.sampleRate * seconds);
    const impulse = this.context.createBuffer(2, length, this.context.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  tone(frequency, when, duration, level = 0.15, pan = 0, type = 'sine') {
    if (!this.enabled || !this.context) return;
    const ctx = this.context;
    const oscillator = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();
    const panner = ctx.createStereoPanner();
    const filter = ctx.createBiquadFilter();
    const start = ctx.currentTime + when;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(frequency * 2.01, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    overtoneGain.gain.setValueAtTime(0.0001, start);
    overtoneGain.gain.exponentialRampToValueAtTime(level * 0.14, start + 0.015);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.65);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4200, start);
    filter.frequency.exponentialRampToValueAtTime(1600, start + duration);
    panner.pan.value = pan;
    oscillator.connect(gain);
    overtone.connect(overtoneGain);
    gain.connect(filter);
    overtoneGain.connect(filter);
    filter.connect(panner);
    panner.connect(this.master);
    oscillator.start(start);
    overtone.start(start);
    oscillator.stop(start + duration + 0.1);
    overtone.stop(start + duration + 0.1);
  }

  playWake() {
    if (!this.enabled) return;
    const notes = ISLAND_NOTES[0];
    notes.forEach((note, index) => {
      this.tone(note, index * 0.12, 1.8 - index * 0.16, 0.11, (index - 1.5) * 0.16);
    });
  }

  playLaunch(islandIndex) {
    if (!this.enabled) return;
    const notes = ISLAND_NOTES[islandIndex % ISLAND_NOTES.length];
    this.tone(notes[1] * 2, 0, 0.65, 0.08, -0.15);
    this.tone(notes[2] * 2, 0.045, 0.85, 0.055, -0.05);
  }

  playArrival(islandIndex, revealLevel) {
    if (!this.enabled) return;
    const notes = ISLAND_NOTES[islandIndex % ISLAND_NOTES.length];
    const pan = islandIndex % 2 === 0 ? 0.2 : -0.2;
    const base = revealLevel >= 2 ? 0 : 1;
    [notes[base], notes[base + 1], notes[(base + 2) % 4]].forEach((note, index) => {
      this.tone(note, 0.04 + index * 0.16, 2.5 - index * 0.22, 0.075, pan + (index - 1) * 0.1);
      this.tone(note * 2, 0.08 + index * 0.16, 1.4, 0.025, pan + (index - 1) * 0.1, 'triangle');
    });
    if (revealLevel >= 2) {
      notes.forEach((note, index) => {
        this.tone(note * 2, 0.48 + index * 0.09, 0.9, 0.018, Math.sin(index + islandIndex) * 0.25, 'sine');
      });
    }
  }
}
