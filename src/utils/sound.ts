import { SongTrack } from '../types/app';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  return audioCtx;
}

export function unlockAudio(): void {
  try {
    const ctx = getCtx();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  } catch {
    // ignore
  }
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function playNote(
  freq: number,
  duration = 0.22,
  type: OscillatorType = 'triangle',
  volume = 0.14,
  startDelay = 0
): void {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime + startDelay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  } catch {
    // ignore
  }
}

export function playCrystalTap(): void {
  playNote(880, 0.09, 'sine', 0.1);
  playNote(1318.5, 0.11, 'triangle', 0.06, 0.025);
}

export function playSparkle(): void {
  const notes = [1046.5, 1318.5, 1567.98, 2093];
  notes.forEach((n, idx) => {
    playNote(n, 0.16, 'sine', 0.08, idx * 0.045);
  });
}

export function playSuccessChime(): void {
  playNote(523.25, 0.14, 'triangle', 0.14, 0);
  playNote(659.25, 0.14, 'triangle', 0.14, 0.09);
  playNote(783.99, 0.18, 'triangle', 0.15, 0.18);
  playNote(1046.5, 0.32, 'sine', 0.14, 0.27);
}

export function playGentleTryAgain(): void {
  playNote(392, 0.14, 'sine', 0.1, 0);
  playNote(349.23, 0.2, 'sine', 0.1, 0.12);
}

export function playCelebration(): void {
  const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
  const delays = [0, 0.09, 0.18, 0.27, 0.4, 0.5, 0.62];
  melody.forEach((freq, i) => {
    playNote(freq, i === melody.length - 1 ? 0.5 : 0.16, i % 2 === 0 ? 'triangle' : 'sine', 0.14, delays[i]);
  });
}

function playDrumKick(ctx: AudioContext, time: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(140, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
  gain.gain.setValueAtTime(0.22, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.17);
}

function playSoftClap(ctx: AudioContext, time: number): void {
  const bufferSize = ctx.sampleRate * 0.07;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  filter.Q.value = 0.8;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.07, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.07);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(time);
}

export class MusicStagePlayer {
  private rafId: number | null = null;
  private startPerf = 0;
  private isPlaying = false;
  private song: SongTrack | null = null;
  private tempoFactor = 1.0;
  private lastScheduledBeat = -1;
  private onProgress: (beat: number, finished: boolean) => void;

  constructor(onProgress: (beat: number, finished: boolean) => void) {
    this.onProgress = onProgress;
  }

  public start(song: SongTrack, tempoFactor = 1.0): void {
    this.stop();
    unlockAudio();
    this.song = song;
    this.tempoFactor = tempoFactor;
    this.isPlaying = true;
    this.startPerf = performance.now();
    this.lastScheduledBeat = -1;

    const tick = () => {
      if (!this.isPlaying || !this.song) return;
      const elapsedSec = (performance.now() - this.startPerf) / 1000;
      const beatsPerSec = (this.song.bpm * this.tempoFactor) / 60;
      const currentBeat = elapsedSec * beatsPerSec;

      // Schedule discrete beat events on a quarter-beat (0.25) grid
      const beatIndex = Math.floor(currentBeat * 4);
      if (beatIndex > this.lastScheduledBeat) {
        for (let b = this.lastScheduledBeat + 1; b <= beatIndex; b++) {
          this.triggerQuarterBeat(b / 4, beatsPerSec);
        }
        this.lastScheduledBeat = beatIndex;
      }

      if (currentBeat >= this.song.totalBeats) {
        this.onProgress(this.song.totalBeats, true);
        this.stop();
        return;
      }

      this.onProgress(currentBeat, false);
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private triggerQuarterBeat(beat: number, beatsPerSec: number): void {
    if (!this.song) return;
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const secPerBeat = 1 / beatsPerSec;

    // Gentle pop drum groove on whole beats only
    const isWhole = Math.abs(beat - Math.round(beat)) < 0.01;
    if (isWhole) {
      const bInt = Math.round(beat) % 4;
      if (bInt === 0 || bInt === 2) playDrumKick(ctx, now);
      if (bInt === 1 || bInt === 3) playSoftClap(ctx, now);
    }

    // Melody notes (exact 0.25-beat resolution)
    for (const m of this.song.melodyMidi) {
      if (Math.abs(m.beat - beat) < 0.04) {
        const durSec = Math.max(0.14, m.dur * secPerBeat * 0.9);
        playNote(midiToFreq(m.note), durSec, 'triangle', 0.14);
        playNote(midiToFreq(m.note + 12), durSec * 0.55, 'sine', 0.03);
      }
    }

    // Warm pastel pad chords
    for (const ch of this.song.chords) {
      if (Math.abs(ch.beat - beat) < 0.04) {
        const durSec = Math.max(0.35, ch.dur * secPerBeat * 0.92);
        ch.notes.forEach((note) => {
          playNote(midiToFreq(note), durSec, 'sine', 0.04);
        });
      }
    }
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
