// Procedural WebAudio sound effects & warm cozy café background loop
class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicPlaying = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.musicPlaying) {
      this.startAmbientCafeMusic();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration = 0.14, type = 'sine', gainVal = 0.12, slideTo = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration = 0.2, gainVal = 0.06, bandpassFreq = 1200) {
    if (this.muted || !this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = bandpassFreq;
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  pickup() {
    this.init();
    this.playTone(520, 0.09, 'triangle', 0.12, 740);
  }

  place() {
    this.init();
    this.playTone(360, 0.09, 'sine', 0.11, 260);
  }

  applianceStart(kind) {
    this.init();
    if (kind === 'mixer') {
      this.playTone(180, 0.35, 'sawtooth', 0.05, 290);
    } else if (kind === 'torch' || kind === 'stove' || kind === 'waffle') {
      this.playNoise(0.38, 0.08, 1900);
    } else if (kind === 'espresso') {
      this.playNoise(0.45, 0.07, 2600);
    } else if (kind === 'freezer') {
      this.playTone(880, 0.22, 'sine', 0.08, 620);
    } else {
      this.playTone(440, 0.16, 'triangle', 0.09, 550);
    }
  }

  ding() {
    this.init();
    this.playTone(1046.5, 0.42, 'sine', 0.14);
    setTimeout(() => this.playTone(1318.5, 0.48, 'sine', 0.11), 90);
  }

  serveSuccess() {
    this.init();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.28, 'triangle', 0.13), idx * 75);
    });
  }

  error() {
    this.init();
    this.playTone(210, 0.22, 'sawtooth', 0.09, 155);
  }

  doorBell() {
    this.init();
    this.playTone(987.77, 0.25, 'sine', 0.08);
    setTimeout(() => this.playTone(783.99, 0.32, 'sine', 0.07), 140);
  }

  startAmbientCafeMusic() {
    if (!this.ctx || this.musicPlaying) return;
    this.musicPlaying = true;
    // Gentle Parisian waltz-inspired Rhodes chords
    const progression = [
      [261.63, 329.63, 392.00, 493.88], // Cmaj7
      [293.66, 349.23, 440.00, 523.25], // Dm7
      [392.00, 493.88, 587.33, 698.46], // G7
      [261.63, 329.63, 392.00, 523.25], // C6
      [220.00, 261.63, 329.63, 392.00], // Am7
      [293.66, 369.99, 440.00, 523.25], // D7
      [293.66, 349.23, 440.00, 493.88], // Dm6
      [392.00, 440.00, 493.88, 659.25], // G13
    ];
    let step = 0;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const chord = progression[step % progression.length];
      chord.forEach((freq, i) => {
        setTimeout(() => {
          this.playTone(freq * 0.5, 1.4, 'sine', 0.018);
        }, i * 110);
      });
      step++;
    }, 2400);
  }
}

export const sound = new SoundManager();
