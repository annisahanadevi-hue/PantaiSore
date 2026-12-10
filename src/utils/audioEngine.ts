/**
 * Procedural Web Audio API Soundscape for Sunset Beach VR
 * Generates realistic dynamic ocean waves, wind breeze, footsteps, and shorebirds
 * 100% self-contained with no external audio file dependencies.
 */

class BeachAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private masterGain: GainNode | null = null;

  // Ocean wave nodes
  private oceanGain: GainNode | null = null;
  private oceanFilter: BiquadFilterNode | null = null;
  private oceanNoiseNode: AudioBufferSourceNode | null = null;
  private waveCycleInterval: number | null = null;

  // Shore foam fizz
  private foamGain: GainNode | null = null;

  // Wind breeze nodes
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windNoiseNode: AudioBufferSourceNode | null = null;

  // Drone/Ambience
  private droneGain: GainNode | null = null;

  // Seagull timer
  private seagullTimer: number | null = null;

  private isRunning: boolean = false;

  public init() {
    if (this.ctx) return;
    try {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtxClass();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.setupOceanWaves();
      this.setupWindBreeze();
      this.setupWarmSunsetDrone();
      this.startShorebirds();

      this.isRunning = true;
    } catch (err) {
      console.warn('AudioContext initialization deferred:', err);
    }
  }

  public resume() {
    if (!this.ctx) {
      this.init();
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Create a 5-second seamless loopable pink/brown noise buffer
  private createNoiseBuffer(type: 'pink' | 'brown' | 'white'): AudioBuffer {
    if (!this.ctx) throw new Error('No audio context');
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 6; // 6 seconds
    const buffer = this.ctx.createBuffer(2, bufferSize, sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const output = buffer.getChannelData(channel);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      let lastOut = 0.0;

      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;

        if (type === 'pink') {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
          b6 = white * 0.115926;
        } else if (type === 'brown') {
          lastOut = (lastOut + 0.02 * white) / 1.02;
          output[i] = lastOut * 3.5;
        } else {
          output[i] = white * 0.15;
        }
      }
    }
    return buffer;
  }

  private setupOceanWaves() {
    if (!this.ctx || !this.masterGain) return;

    const noiseBuffer = this.createNoiseBuffer('brown');
    this.oceanNoiseNode = this.ctx.createBufferSource();
    this.oceanNoiseNode.buffer = noiseBuffer;
    this.oceanNoiseNode.loop = true;

    this.oceanFilter = this.ctx.createBiquadFilter();
    this.oceanFilter.type = 'lowpass';
    this.oceanFilter.frequency.setValueAtTime(320, this.ctx.currentTime);
    this.oceanFilter.Q.setValueAtTime(2.5, this.ctx.currentTime);

    this.oceanGain = this.ctx.createGain();
    this.oceanGain.gain.setValueAtTime(0.4, this.ctx.currentTime);

    // High fizz foam layer
    const foamBuffer = this.createNoiseBuffer('pink');
    const foamNoise = this.ctx.createBufferSource();
    foamNoise.buffer = foamBuffer;
    foamNoise.loop = true;

    const foamFilter = this.ctx.createBiquadFilter();
    foamFilter.type = 'bandpass';
    foamFilter.frequency.setValueAtTime(1400, this.ctx.currentTime);
    foamFilter.Q.setValueAtTime(1.2, this.ctx.currentTime);

    this.foamGain = this.ctx.createGain();
    this.foamGain.gain.setValueAtTime(0.08, this.ctx.currentTime);

    foamNoise.connect(foamFilter);
    foamFilter.connect(this.foamGain);
    this.foamGain.connect(this.masterGain);

    this.oceanNoiseNode.connect(this.oceanFilter);
    this.oceanFilter.connect(this.oceanGain);
    this.oceanGain.connect(this.masterGain);

    this.oceanNoiseNode.start();
    foamNoise.start();

    // Natural 7.5 second rhythmic wave swell simulation
    this.waveCycleInterval = window.setInterval(() => {
      if (!this.ctx || !this.oceanGain || !this.oceanFilter || !this.foamGain) return;
      const t = this.ctx.currentTime;
      const period = 7.0 + Math.random() * 1.5;

      // Swell up
      this.oceanFilter.frequency.cancelScheduledValues(t);
      this.oceanFilter.frequency.setValueAtTime(this.oceanFilter.frequency.value, t);
      this.oceanFilter.frequency.exponentialRampToValueAtTime(750 + Math.random() * 150, t + period * 0.45);
      this.oceanFilter.frequency.exponentialRampToValueAtTime(280, t + period);

      this.oceanGain.gain.cancelScheduledValues(t);
      this.oceanGain.gain.setValueAtTime(this.oceanGain.gain.value, t);
      this.oceanGain.gain.linearRampToValueAtTime(0.65, t + period * 0.4);
      this.oceanGain.gain.linearRampToValueAtTime(0.25, t + period);

      // Foam wash at crest & recession
      this.foamGain.gain.cancelScheduledValues(t);
      this.foamGain.gain.setValueAtTime(this.foamGain.gain.value, t);
      this.foamGain.gain.linearRampToValueAtTime(0.18, t + period * 0.48);
      this.foamGain.gain.exponentialRampToValueAtTime(0.03, t + period);
    }, 7500);
  }

  private setupWindBreeze() {
    if (!this.ctx || !this.masterGain) return;

    const windBuffer = this.createNoiseBuffer('pink');
    this.windNoiseNode = this.ctx.createBufferSource();
    this.windNoiseNode.buffer = windBuffer;
    this.windNoiseNode.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.setValueAtTime(450, this.ctx.currentTime);
    this.windFilter.Q.setValueAtTime(1.0, this.ctx.currentTime);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0.12, this.ctx.currentTime);

    this.windNoiseNode.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);

    this.windNoiseNode.start();

    // Gentle wind gusts
    window.setInterval(() => {
      if (!this.ctx || !this.windFilter || !this.windGain) return;
      const t = this.ctx.currentTime;
      const gustFreq = 300 + Math.random() * 350;
      const gustVol = 0.08 + Math.random() * 0.12;
      this.windFilter.frequency.cancelScheduledValues(t);
      this.windFilter.frequency.linearRampToValueAtTime(gustFreq, t + 3.0);
      this.windGain.gain.cancelScheduledValues(t);
      this.windGain.gain.linearRampToValueAtTime(gustVol, t + 2.5);
    }, 6000);
  }

  private setupWarmSunsetDrone() {
    if (!this.ctx || !this.masterGain) return;

    // Very subtle warm harmonic chord (F# major chord in low octave, creates pure relaxation)
    const freqs = [92.5, 116.54, 138.59]; // F#2, A#2, C#3
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.025, this.ctx.currentTime);
    this.droneGain.connect(this.masterGain);

    freqs.forEach((f) => {
      if (!this.ctx || !this.droneGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, this.ctx.currentTime);
      const oscGain = this.ctx.createGain();
      oscGain.gain.setValueAtTime(0.33, this.ctx.currentTime);
      osc.connect(oscGain);
      oscGain.connect(this.droneGain);
      osc.start();
    });
  }

  private startShorebirds() {
    const scheduleNext = () => {
      const delay = 9000 + Math.random() * 16000;
      this.seagullTimer = window.setTimeout(() => {
        this.playSeagullCall();
        scheduleNext();
      }, delay);
    };
    scheduleNext();
  }

  private playSeagullCall() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      const baseFreq = 1600 + Math.random() * 300;
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq + 600, t + 0.12);
      osc.frequency.exponentialRampToValueAtTime(baseFreq - 200, t + 0.45);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.028, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.6);
    } catch {
      // Ignore
    }
  }

  /**
   * Spatial audio updater based on player position:
   * Sea is located around z <= -12.
   * Distance to shore line attenuates ocean volume vs wind volume.
   */
  public updateSpatialListener(x: number, y: number, z: number) {
    if (!this.ctx || !this.oceanGain || !this.windGain) return;

    // Shoreline is at z = -12
    const distToShore = Math.max(0, z - (-12));
    // As player moves back towards dunes (z = 40), ocean gets softer
    const oceanFactor = Math.max(0.18, 1.0 - Math.min(1.0, distToShore / 65));
    // When very close to water or in water (z <= -12), ocean is at full volume
    const finalOceanVol = (z < -12 ? 0.8 : 0.65) * oceanFactor;

    const t = this.ctx.currentTime;
    this.oceanGain.gain.setValueAtTime(Math.min(0.9, finalOceanVol), t);

    // Wind increases slightly near cliffs and higher dunes
    const duneHeightFactor = Math.min(1.5, Math.max(0.8, 1.0 + (y - 1.6) * 0.15));
    this.windGain.gain.setValueAtTime(0.1 * duneHeightFactor, t);
  }

  /**
   * Play dynamic footstep sound based on surface
   * surface: 'dry_sand' | 'wet_sand' | 'water'
   */
  public playFootstep(surface: 'dry_sand' | 'wet_sand' | 'water') {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;

      if (surface === 'water') {
        // Gentle water splash
        const buffer = this.createNoiseBuffer('pink');
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800 + Math.random() * 400, t);
        filter.Q.setValueAtTime(1.8, t);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        noise.start(t);
        noise.stop(t + 0.3);
      } else if (surface === 'wet_sand') {
        // Damp squelch / soft heavy step
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(95 + Math.random() * 20, t);
        osc.frequency.exponentialRampToValueAtTime(45, t + 0.14);

        gain.gain.setValueAtTime(0.07, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.16);
      } else {
        // Dry sand soft crunch
        const buffer = this.createNoiseBuffer('pink');
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(400 + Math.random() * 150, t);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        noise.start(t);
        noise.stop(t + 0.2);
      }
    } catch {
      // Audio playback safety
    }
  }

  public playShellInteract() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(1320, t + 0.12);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.32);
    } catch {
      // Ignore
    }
  }

  public playShellCollect() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      // Uplifting sparkling dual chime (C6 -> E6 -> G6)
      const freqs = [1046.5, 1318.5, 1567.98];
      freqs.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const noteTime = t + idx * 0.08;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, noteTime);
        gain.gain.setValueAtTime(0.09, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.45);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(noteTime);
        osc.stop(noteTime + 0.5);
      });
    } catch {
      // Ignore
    }
  }

  public playAllShellsCompleted() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      const chord = [523.25, 659.25, 783.99, 1046.5]; // C major triumph
      chord.forEach((freq, i) => {
        if (!this.ctx || !this.masterGain) return;
        const noteTime = t + i * 0.1;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, noteTime);
        gain.gain.setValueAtTime(0.08, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 1.2);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(noteTime);
        osc.stop(noteTime + 1.3);
      });
    } catch {
      // Ignore
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.7, this.ctx.currentTime);
    }
  }

  public getMuted() {
    return this.isMuted;
  }

  public destroy() {
    if (this.waveCycleInterval) clearInterval(this.waveCycleInterval);
    if (this.seagullTimer) clearTimeout(this.seagullTimer);
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}

export const beachAudio = new BeachAudioEngine();
