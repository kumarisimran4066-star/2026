/**
 * Gentle Web Audio ambient chord loop for the default "Golden Hour Tape" track.
 * Plays warm filtered Rhodes-like pads so the music player feels alive immediately
 * even before the user uploads their own personal audio files.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private intervalId: number | null = null;
  private running = false;
  private volume = 0.55;
  private chordIndex = 0;

  // Warm major 7th & add9 voicings (Fmaj7, Em7, Dm9, Cmaj9)
  private chords = [
    [174.61, 220.0, 261.63, 329.63],
    [164.81, 196.0, 246.94, 293.66],
    [146.83, 220.0, 261.63, 329.63],
    [130.81, 196.0, 246.94, 293.66],
  ];

  start(volume = 0.55) {
    this.volume = volume;
    if (this.running) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.gain.linearRampToValueAtTime(this.volume * 0.14, this.ctx.currentTime + 1.4);

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 820;
    lowpass.Q.value = 0.7;

    this.masterGain.connect(lowpass);
    lowpass.connect(this.ctx.destination);

    this.running = true;
    this.playChord();
    this.intervalId = window.setInterval(() => this.playChord(), 4800);
  }

  private playChord() {
    if (!this.ctx || !this.masterGain || !this.running) return;
    const now = this.ctx.currentTime;
    const chord = this.chords[this.chordIndex % this.chords.length];
    this.chordIndex += 1;

    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 1.5) * 3.5;

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.exponentialRampToValueAtTime(0.28 / chord.length, now + 1.2 + idx * 0.15);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);

      osc.connect(noteGain);
      noteGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 5.4);
    });
  }

  setVolume(volume: number) {
    this.volume = volume;
    if (this.ctx && this.masterGain && this.running) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(volume * 0.14, this.ctx.currentTime + 0.15);
    }
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.ctx && this.masterGain) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
        const closingCtx = this.ctx;
        window.setTimeout(() => {
          closingCtx.close().catch(() => {});
        }, 500);
      } catch {
        // ignore close errors
      }
    }
    this.ctx = null;
    this.masterGain = null;
  }
}

export const ambientEngine = new AmbientAudioEngine();
