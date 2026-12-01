// audio.js — semua bunyi Kebun Senja disintesis sendiri dengan WebAudio.
// Tanpa file audio eksternal: tanam, siram, panen, koin, klik, dan pergantian
// hari masing-masing punya motif nada pendeknya sendiri.

export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return true;
    }
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    this.context = new AudioContextClass();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Gemercik air: noise pendek lewat lowpass.
  splash() {
    if (!this.context || this.muted) return;
    const dur = 0.28;
    const t0 = this.context.currentTime;
    const buffer = this.context.createBuffer(1, Math.floor(this.context.sampleRate * dur), this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = this.context.createBufferSource();
    src.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, t0);
    filter.frequency.exponentialRampToValueAtTime(500, t0 + dur);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.35, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  plant() {
    this.tone(320, 0.12, 'triangle', 0.25, 0, 520);
    this.tone(520, 0.1, 'sine', 0.15, 0.07);
  }

  water() {
    this.splash();
    this.tone(620, 0.18, 'sine', 0.08, 0.05, 380);
  }

  harvest() {
    this.tone(660, 0.1, 'triangle', 0.22);
    this.tone(880, 0.12, 'triangle', 0.22, 0.08);
    this.tone(1174, 0.16, 'sine', 0.18, 0.16);
  }

  coin() {
    this.tone(988, 0.09, 'square', 0.1);
    this.tone(1319, 0.18, 'square', 0.1, 0.08);
  }

  click() {
    this.tone(440, 0.06, 'sine', 0.15);
  }

  error() {
    this.tone(180, 0.16, 'sawtooth', 0.12, 0, 120);
  }

  newDay() {
    this.tone(523, 0.14, 'sine', 0.18);
    this.tone(659, 0.14, 'sine', 0.18, 0.12);
    this.tone(784, 0.22, 'sine', 0.18, 0.24);
  }

  // Musik latar: arpeggio pentatonik pelan, dijadwalkan tiap 450 ms.
  startMusic() {
    if (!this.context || this.musicTimer) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33];
    this.musicTimer = window.setInterval(() => {
      if (this.muted || document.hidden) return;
      const note = notes[this.musicStep % notes.length];
      this.tone(note, 0.4, 'sine', 0.045);
      this.musicStep += 1;
    }, 450);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
