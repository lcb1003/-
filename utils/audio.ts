// Simple synthesizer using Web Audio API
let audioCtx: AudioContext | null = null;

const getAudioContext = () => {
  if (!audioCtx) {
    // Create AudioContext on demand
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  return audioCtx;
};

// Helper to resume context if suspended (browser autoplay policy)
const ensureAudioContext = () => {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(e => console.error("Audio resume failed", e));
  }
  return ctx;
};

export const playClickSound = () => {
  try {
    const ctx = ensureAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    // Woodblock-ish "pop"
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(800, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.1);
  } catch (e) {
    // Ignore audio errors
  }
};

export const playBlockedSound = () => {
  try {
    const ctx = ensureAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    // Dull low thud
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(150, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.1);

    // Filter to make it sound like hitting wood/stone
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 200;

    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.1);
  } catch (e) {
    // Ignore
  }
};

export const playMatchSound = () => {
  try {
    const ctx = ensureAudioContext();
    const now = ctx.currentTime;
    
    // Major triad arpeggio (C5, E5, G5)
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.value = freq;
      
      // Bell-like envelope
      gain.gain.setValueAtTime(0, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.2, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.08 + 0.4);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.4);
    });
  } catch (e) {}
};

export const playWinSound = () => {
  try {
    const ctx = ensureAudioContext();
    const now = ctx.currentTime;
    // Victory fanfare (C4, E4, G4, C5)
    const notes = [261.63, 329.63, 392.00, 523.25];
    
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.value = freq;
      
      const startTime = now + i * 0.15;
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.5);
    });
    
    // Add a final high glissando for celebration
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.frequency.setValueAtTime(523.25, now + 0.6);
    osc2.frequency.linearRampToValueAtTime(1046.50, now + 1.0); // C5 to C6
    gain2.gain.setValueAtTime(0.1, now + 0.6);
    gain2.gain.linearRampToValueAtTime(0, now + 1.0);
    
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.6);
    osc2.stop(now + 1.0);

  } catch (e) {}
};

export const playLoseSound = () => {
  try {
    const ctx = ensureAudioContext();
    const now = ctx.currentTime;
    // Sad descending tritone/chromatic
    const notes = [392.00, 369.99, 349.23, 329.63]; // G4, F#4, F4, E4
    
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth'; // Harsher sound
      osc.frequency.value = freq;
      
      const startTime = now + i * 0.3;
      const duration = 0.4;
      
      gain.gain.setValueAtTime(0.1, startTime);
      gain.gain.linearRampToValueAtTime(0, startTime + duration);

      // Lowpass filter to dampen the sawtooth slightly
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1000;
      
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    });
  } catch (e) {}
};

class BackgroundMusicSystem {
  private isPlaying: boolean = false;
  private timerId: number | null = null;
  private noteIndex: number = 0;
  // Simple cheerful looping melody (C major pentatonic-ish)
  // Frequencies: C4=261.63, D4=293.66, E4=329.63, F4=349.23, G4=392.00, A4=440.00
  private melody: number[] = [
    329.63, 392.00, 329.63, 261.63, // E G E C
    329.63, 392.00, 440.00, 392.00, // E G A G
    349.23, 440.00, 349.23, 293.66, // F A F D
    349.23, 392.00, 349.23, 329.63  // F G F E
  ];

  init() {
    ensureAudioContext();
  }

  play() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.playNextNote();
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private playNextNote() {
    if (!this.isPlaying) return;

    try {
      const ctx = ensureAudioContext();
      const freq = this.melody[this.noteIndex % this.melody.length];
      
      // Create oscillator for this note
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.value = freq;
      
      const now = ctx.currentTime;
      const duration = 0.4;
      
      // Very quiet background level (0.02) to not annoy user
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.02, now + 0.05); // Attack
      gain.gain.linearRampToValueAtTime(0, now + duration); // Decay
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now);
      osc.stop(now + duration);
      
      this.noteIndex++;
      
      // Schedule next note
      this.timerId = window.setTimeout(() => {
        this.playNextNote();
      }, 400);
    } catch (e) {
      // Ignore audio errors during loop
    }
  }
}

export const MusicSystem = new BackgroundMusicSystem();