import type { GameId } from '../types';

type SoundKind = 'hit' | 'hurt' | 'win' | 'shoot' | 'count';

export class ArcadeAudio {
  context: AudioContext | null = null;
  enabled = true;
  volume = 0.45;
  unlock() {
    try {
      this.context ??= new AudioContext();
      void this.context.resume().catch(() => {});
    } catch {
      /* Gameplay works without audio. */
    }
  }
  private tone(
    frequency: number,
    endFrequency: number,
    duration: number,
    amount: number,
    type: OscillatorType = 'sine',
    delay = 0,
  ) {
    const context = this.context;
    if (!context) return;
    const start = context.currentTime + delay,
      oscillator = context.createOscillator(),
      gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    gain.gain.setValueAtTime(Math.max(0.001, this.volume * amount), start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }
  private noise(duration: number, cutoff: number, amount: number, highpass = false) {
    const context = this.context;
    if (!context) return;
    const length = Math.ceil(context.sampleRate * duration),
      buffer = context.createBuffer(1, length, context.sampleRate),
      data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      gain = context.createGain();
    filter.type = highpass ? 'highpass' : 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(this.volume * amount, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    source.start();
  }
  play(kind: SoundKind = 'hit', game?: GameId) {
    if (!this.enabled || !this.context || this.context.state !== 'running') return;
    if (kind === 'count') {
      this.tone(520, 420, 0.1, 0.1, 'sine');
      return;
    }
    if (kind === 'win') {
      this.tone(523, 520, 0.32, 0.075, 'sine');
      this.tone(659, 650, 0.32, 0.065, 'sine', 0.08);
      this.tone(784, 770, 0.42, 0.06, 'sine', 0.16);
      return;
    }
    if (kind === 'hurt') {
      this.tone(135, 48, 0.35, 0.15, 'sawtooth');
      this.noise(0.18, 520, 0.07);
      return;
    }
    if (game === 'air-slice' && kind === 'hit') {
      this.noise(0.12, 1_800, 0.11, true);
      this.tone(1_100, 420, 0.1, 0.035, 'triangle');
      return;
    }
    if (game === 'air-box' && kind === 'hit') {
      this.noise(0.1, 620, 0.14);
      this.tone(105, 58, 0.14, 0.18, 'sine');
      return;
    }
    if (game === 'finger-shot' && kind === 'shoot') {
      this.tone(1_250, 260, 0.13, 0.085, 'sawtooth');
      return;
    }
    if (game === 'face-fly' && kind === 'shoot') {
      this.noise(0.16, 900, 0.065);
      this.tone(260, 190, 0.15, 0.045, 'triangle');
      return;
    }
    if (game === 'blink-battle' && kind === 'shoot') {
      this.tone(880, 1_060, 0.18, 0.09, 'sine');
      return;
    }
    if (kind === 'shoot') this.tone(720, 330, 0.14, 0.08, 'square');
    else {
      this.tone(680, 460, 0.12, 0.08, 'triangle');
      this.noise(0.08, 1_400, 0.035);
    }
  }
  close() {
    void this.context?.close().catch(() => {});
    this.context = null;
  }
}
