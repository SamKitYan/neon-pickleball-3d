// Procedural Web Audio API Arcade SFX Synthesizer (Zero external audio files needed)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  init() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  _canPlay() {
    if (!this.enabled) return false;
    this.init();
    return Boolean(this.ctx);
  }

  // Signature hollow-plastic pickleball paddle "POP!"
  playPaddleHit(power = 1.0, isPerfect = false, shotType = 'drive') {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;

    // Sharp woody/plastic pop oscillator
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = shotType === 'dink' ? 'sine' : 'triangle';

    const baseFreq = shotType === 'dink' ? 520 : shotType === 'lob' ? 420 : 640 * Math.min(1.4, power);
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.065);

    gain.gain.setValueAtTime(0.32 * Math.min(1.3, power), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);

    // Crisp transient click (plastic impact)
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.03);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = shotType === 'dink' ? 1100 : 2100;
    filter.Q.value = 2.0;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.22 * Math.min(1.3, power), now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);

    if (isPerfect) {
      this._playTone(1046.5, 1567.98, 0.14, 'sine', 0.14, 0.01);
    }
  }

  playBounce(intensity = 1.0) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.045);
    gain.gain.setValueAtTime(0.16 * Math.min(1.2, intensity), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playNetHit() {
    if (!this._canPlay()) return;
    this._playTone(150, 65, 0.14, 'sawtooth', 0.18);
  }

  playDash() {
    if (!this._canPlay()) return;
    this._playTone(280, 720, 0.12, 'triangle', 0.15);
  }

  playFeverSkill(skillId) {
    if (!this._canPlay()) return;
    if (skillId === 'inferno_smash') {
      this._playTone(160, 48, 0.42, 'sawtooth', 0.30);
      this._playTone(520, 120, 0.28, 'square', 0.15, 0.02);
    } else if (skillId === 'phantom_curve') {
      this._playTone(320, 980, 0.25, 'sine', 0.22);
      this._playTone(980, 420, 0.25, 'triangle', 0.18, 0.12);
    } else if (skillId === 'cryo_freeze') {
      this._playTone(1318, 2093, 0.24, 'sine', 0.16);
      this._playTone(1760, 2637, 0.30, 'triangle', 0.14, 0.06);
    } else {
      // volt_zone
      this._playTone(880, 220, 0.35, 'sawtooth', 0.18);
      this._playTone(1760, 440, 0.22, 'square', 0.12, 0.05);
    }
  }

  playWhistle() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2650, now);
    lfo.frequency.value = 34;
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.20, now + 0.03);
    gain.gain.setValueAtTime(0.20, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.38);
    lfo.stop(now + 0.38);
  }

  playPoint(isPlayerTeam) {
    if (!this._canPlay()) return;
    if (isPlayerTeam) {
      this._playTone(523.25, 523.25, 0.11, 'triangle', 0.18, 0);
      this._playTone(659.25, 659.25, 0.11, 'triangle', 0.18, 0.09);
      this._playTone(783.99, 1046.5, 0.22, 'triangle', 0.22, 0.18);
    } else {
      this._playTone(392, 349, 0.14, 'sawtooth', 0.12, 0);
      this._playTone(311, 261, 0.22, 'sawtooth', 0.12, 0.12);
    }
  }

  playMatchEnd(didWin) {
    if (!this._canPlay()) return;
    const notes = didWin
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [440, 392, 349.23, 293.66];
    notes.forEach((n, idx) => {
      this._playTone(n, n * 1.01, 0.22, 'triangle', 0.2, idx * 0.11);
    });
  }

  _playTone(startFreq, endFreq, duration, type = 'sine', volume = 0.2, delay = 0) {
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}

export const sound = new SoundEngine();
