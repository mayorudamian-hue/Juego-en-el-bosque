// Procedural sound synthesis using the Web Audio API
// Generates fully synthetic, safe howling wind, fireplace crackle, forest birds, relaxing ambient music, and natural footsteps

export class AmbientAudio {
  private static ctx: AudioContext | null = null;
  private static isPlaying = false;
  
  // Track current environment simulated hour (0.0 - 24.0)
  public static activeHour = 12.0;

  // Sound sources & nodes
  private static windSource: AudioBufferSourceNode | null = null;
  private static windFilter: BiquadFilterNode | null = null;
  public static analyser: AnalyserNode | null = null;

  // Centralized volume gain nodes for continuous real-time changes
  private static masterGain: GainNode | null = null;
  private static windGainNode: GainNode | null = null;
  private static fireGainNode: GainNode | null = null;
  private static musicGainNode: GainNode | null = null;

  // Timing/interval registers
  private static windTimerId: any = null;
  private static fireTimerId: any = null;
  private static birdTimerId: any = null;
  private static musicTimerId: any = null;
  private static bellTimerId: any = null;

  // Volume values (0.0 to 1.0 representation inside sliders)
  public static masterVolume = 0.5;
  public static windVolume = 0.45;
  public static fireVolume = 0.4;
  public static birdVolume = 0.5;
  public static footstepVolume = 0.45;
  public static musicVolume = 0.55;

  // Track footstep counts for stereo alternating panning
  private static stepCounter = 0;

  // Dynamic gust tracking (exposed for both audio synthesis and ThreeCanvas swaying animations)
  public static windGustIntensity = 0.0;
  private static gustState: 'none' | 'rising' | 'holding' | 'falling' = 'none';
  private static gustTimer = 0;
  private static gustPeakStrength = 0.0;

  public static start() {
    if (this.isPlaying) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      const context = this.ctx;
      const now = context.currentTime;

      // Create main routing tree
      this.masterGain = context.createGain();
      this.masterGain.gain.setValueAtTime(this.masterVolume, now);

      this.analyser = context.createAnalyser();
      this.analyser.fftSize = 256; // 128 frequency bands
      this.masterGain.connect(this.analyser);
      this.analyser.connect(context.destination);

      this.windGainNode = context.createGain();
      this.windGainNode.gain.setValueAtTime(this.windVolume * 0.08, now);
      this.windGainNode.connect(this.masterGain);

      this.fireGainNode = context.createGain();
      this.fireGainNode.gain.setValueAtTime(this.fireVolume * 0.024, now);
      this.fireGainNode.connect(this.masterGain);

      this.musicGainNode = context.createGain();
      this.musicGainNode.gain.setValueAtTime(this.musicVolume * 0.12, now);
      this.musicGainNode.connect(this.masterGain);

      // --- 1. PROCEDURAL WIND (White noise + bandpass resonance sweeps) ---
      const bufferSize = 2 * context.sampleRate;
      const noiseBuffer = context.createBuffer(1, bufferSize, context.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      this.windSource = context.createBufferSource();
      this.windSource.buffer = noiseBuffer;
      this.windSource.loop = true;

      this.windFilter = context.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.Q.value = 3.2; // organic sweep breath width
      this.windFilter.frequency.value = 320;

      this.windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGainNode);
      this.windSource.start(now);

      let windTime = 0;
      const modulateWind = () => {
        if (!this.isPlaying || !this.windFilter || !this.ctx || !this.windGainNode) return;
        windTime += 0.08;

        // --- GUST STATE MACHINE ---
        // Every 100ms, update the current gust intensity
        if (AmbientAudio.gustState === 'none') {
          // Check if a new gust should start (average once every 12-15 seconds)
          if (Math.random() < 0.008) {
            AmbientAudio.gustState = 'rising';
            AmbientAudio.gustPeakStrength = 0.35 + Math.random() * 0.65; // peak between 0.35 and 1.00
            AmbientAudio.gustTimer = 0;
          }
        } else if (AmbientAudio.gustState === 'rising') {
          // Rise over ~1.5 to 2.5 seconds (15 to 25 steps)
          AmbientAudio.windGustIntensity += 0.045 * (1.1 + Math.random() * 0.4);
          if (AmbientAudio.windGustIntensity >= AmbientAudio.gustPeakStrength) {
            AmbientAudio.windGustIntensity = AmbientAudio.gustPeakStrength;
            AmbientAudio.gustState = 'holding';
            AmbientAudio.gustTimer = Math.floor(Math.random() * 18) + 12; // Hold for 1.2 to 3 seconds
          }
        } else if (AmbientAudio.gustState === 'holding') {
          AmbientAudio.gustTimer--;
          if (AmbientAudio.gustTimer <= 0) {
            AmbientAudio.gustState = 'falling';
          }
        } else if (AmbientAudio.gustState === 'falling') {
          // Slower release back to calm over ~3.0 to 5.0 seconds (30 to 50 steps)
          AmbientAudio.windGustIntensity -= 0.022 * (1.1 + Math.random() * 0.4);
          if (AmbientAudio.windGustIntensity <= 0.0) {
            AmbientAudio.windGustIntensity = 0.0;
            AmbientAudio.gustState = 'none';
          }
        }

        const baseFreq = 230;
        // Gust increases base filter frequency and sweeps it wilder!
        // When windGustIntensity is 1.0, base frequency can shift up by +185Hz, and sweep range also expands.
        const gustFreqOffset = AmbientAudio.windGustIntensity * 185;
        const sweepRange = 120 + AmbientAudio.windGustIntensity * 155;
        
        const sweep = Math.sin(windTime * 0.3) * sweepRange + Math.cos(windTime * 0.85) * (50 + AmbientAudio.windGustIntensity * 60);
        const targetFreq = Math.max(90, baseFreq + gustFreqOffset + sweep);
        
        // Vary the gain of the wind oscillator slightly around windVolume limit, factoring in gusts!
        const volumeFactor = 0.03 + Math.sin(windTime * 0.3) * 0.025;
        
        // High gust intensity boosts overall volume multiplier (up to 2.5x of original soft default)
        const gustVolumeMultiplier = 1.0 + AmbientAudio.windGustIntensity * 1.5;
        const targetWindGain = this.windVolume * 0.08 * (0.6 + volumeFactor * 10) * gustVolumeMultiplier;

        this.windFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.35);
        this.windGainNode.gain.setTargetAtTime(targetWindGain, this.ctx.currentTime, 0.5);

        this.windTimerId = setTimeout(modulateWind, 100);
      };

      // --- 2. PROCEDURAL FIREPLACE CRACKLING POPPING ---
      const triggerPop = () => {
        if (!this.isPlaying || !this.ctx || !this.fireGainNode) return;
        
        // Random popping frequency intervals
        const nextPopMs = Math.random() * 160 + 40;

        const popOsc = this.ctx.createOscillator();
        const popGain = this.ctx.createGain();
        const popFilter = this.ctx.createBiquadFilter();

        popFilter.type = 'bandpass';
        popFilter.frequency.value = 1100 + Math.random() * 2400;
        popFilter.Q.value = 7.0;

        popOsc.type = 'triangle';
        popOsc.frequency.setValueAtTime(65 + Math.random() * 120, this.ctx.currentTime);
        popOsc.frequency.exponentialRampToValueAtTime(12, this.ctx.currentTime + 0.035);

        // Adjust pop intensity
        popGain.gain.setValueAtTime(0.04 + Math.random() * 0.1, this.ctx.currentTime);
        popGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);

        popOsc.connect(popFilter);
        popFilter.connect(popGain);
        popGain.connect(this.fireGainNode);

        popOsc.start(now);
        popOsc.stop(this.ctx.currentTime + 0.045);

        this.fireTimerId = setTimeout(triggerPop, nextPopMs);
      };

      // --- 3. PROCEDURAL FOREST BIRD SONG (Spatialized & Varied Species) ---
      const triggerBirdSong = () => {
        if (!this.isPlaying || !this.ctx || !this.masterGain) return;

        // Choose a random interval for the next song sequence (every 6 to 11 seconds)
        const nextSongMs = Math.random() * 5000 + 6000;

        // Spatialized Panning: Choose a random location in the stereophonic field (-0.85 to +0.85)
        const birdPan = Math.random() * 1.7 - 0.85;

        // Distance Factor: Farther birds are quieter and have slightly attenuated high frequencies
        const distanceFactor = 0.35 + Math.random() * 0.65;

        // Create a StereoPannerNode dynamically if supported to position the bird in 3D-space
        let pannerNode: StereoPannerNode | null = null;
        if (typeof this.ctx.createStereoPanner === 'function') {
          try {
            pannerNode = this.ctx.createStereoPanner();
            pannerNode.pan.setValueAtTime(birdPan, this.ctx.currentTime);
            pannerNode.connect(this.masterGain);
          } catch (e) {
            pannerNode = null;
          }
        }

        // Species Profile Generator: Consistent pitch/vocal attributes for this specific bird's singing burst
        const speciesPicker = Math.random();
        let speciesBaseFreq = 2200;
        let sweepMultiplier = 1.45;
        let vibratoFreq = 55;
        
        if (speciesPicker < 0.3) {
          // High-frequency Sparrow: Tiny, hyper-active songbirds high up in the cedar canopy
          speciesBaseFreq = 2900 + Math.random() * 400;
          sweepMultiplier = 1.32;
          vibratoFreq = 75;
        } else if (speciesPicker < 0.6) {
          // Golden Robin: Warm, deeper melodic sequences
          speciesBaseFreq = 1600 + Math.random() * 400;
          sweepMultiplier = 1.65;
          vibratoFreq = 45;
        } else {
          // Woodland Finch: Standard bright harmonic sweeps
          speciesBaseFreq = 2100 + Math.random() * 500;
          sweepMultiplier = 1.48;
          vibratoFreq = 60;
        }

        const chirpPattern = Math.random() > 0.45 ? 'upward' : 'trill';
        const numChirps = Math.floor(Math.random() * 3) + 2; // 2 to 4 rapid chirps per burst

        let delayOffset = 0;
        const destinationNode: AudioNode = pannerNode || this.masterGain;

        for (let i = 0; i < numChirps; i++) {
          const startTime = this.ctx.currentTime + delayOffset;
          // Shorter durations for far away birds (attenuation effect)
          const duration = (0.06 + Math.random() * 0.05) * (0.8 + distanceFactor * 0.2);

          const osc = this.ctx.createOscillator();
          const gainNode = this.ctx.createGain();
          osc.type = 'sine';

          // Micro-tuning variation per chirp within the same bird sequence
          const localBaseFreq = speciesBaseFreq + (Math.sin(i * 1.5) * 60);

          if (chirpPattern === 'upward') {
            osc.frequency.setValueAtTime(localBaseFreq, startTime);
            osc.frequency.exponentialRampToValueAtTime(localBaseFreq * sweepMultiplier, startTime + duration);
          } else {
            osc.frequency.setValueAtTime(localBaseFreq, startTime);
            
            const modOsc = this.ctx.createOscillator();
            const modGain = this.ctx.createGain();
            modOsc.frequency.value = vibratoFreq;
            modGain.gain.value = 240 + Math.random() * 80;

            modOsc.connect(modGain);
            modGain.connect(osc.frequency);

            modOsc.start(startTime);
            modOsc.stop(startTime + duration);
          }

          // Volume envelope matching distance/depth
          const maxChirpVolume = this.birdVolume * 0.024 * distanceFactor;
          gainNode.gain.setValueAtTime(0.001, startTime);
          gainNode.gain.linearRampToValueAtTime(maxChirpVolume, startTime + duration * 0.15);
          gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

          osc.connect(gainNode);
          gainNode.connect(destinationNode);

          osc.start(startTime);
          osc.stop(startTime + duration);

          // Stagger chirps naturally
          delayOffset += duration + 0.11 + Math.random() * 0.07;
        }

        this.birdTimerId = setTimeout(triggerBirdSong, nextSongMs);
      };

      // --- 4. PROCEDURAL ATMOSPHERIC BACKGROUND MUSIC (Warm Ambient Pads & Metallic Chime Zen Bells) ---
      const triggerAmbientMusic = () => {
        if (!this.isPlaying || !this.ctx || !this.musicGainNode) return;

        let chordIdx = 0;
        const playNextChord = () => {
          if (!this.isPlaying || !this.ctx || !this.musicGainNode) return;
          
          // Check if dynamic hour is daytime (6:00 AM to 6:00 PM) for more positive vibes
          const isDay = AmbientAudio.activeHour >= 6.0 && AmbientAudio.activeHour < 18.0;

          // Highly positive, bright, uplifting major mode progressions for daytime (Cmaj9, Dm9, Em7, Fmaj9)
          const dayProgressions = [
            [130.81, 164.81, 196.00, 246.94, 293.66], // Cmaj9 (C3, E3, G3, B3, D4)
            [146.83, 174.61, 220.00, 261.63, 293.66], // Dm9 (D3, F3, A3, C4, E4)
            [164.81, 196.00, 246.94, 293.66, 329.63], // Em7 (E3, G3, B3, D4, G4)
            [174.61, 220.00, 261.63, 293.66, 349.23], // Fmaj9 (F3, A3, C4, E4, G4)
          ];

          // Peaceful, deep, reflective and mysterious progression for nighttime (Em9, Am9, Fmaj7, Dm11)
          const nightProgressions = [
            [82.41, 123.47, 164.81, 196.00, 246.94],  // Em9 (E2, B2, E3, G3, B3)
            [110.00, 146.83, 164.81, 220.00, 261.63], // Am9 (A2, D3, E3, A3, C4)
            [87.31, 130.81, 174.61, 220.00, 329.63],  // Fmaj7 (F2, C3, F3, A3, E4)
            [146.83, 196.00, 220.00, 261.63, 293.66], // Dm11 (D3, G3, A3, C4, E4)
          ];

          const activeProgressions = isDay ? dayProgressions : nightProgressions;
          const chord = activeProgressions[chordIdx % activeProgressions.length];
          chordIdx = (chordIdx + 1) % activeProgressions.length;

          const startTime = this.ctx.currentTime;
          const duration = 12.0; // 12 seconds long seamless cycle

          // Dedicated pad chord volume envelope
          const padGain = this.ctx.createGain();
          padGain.gain.setValueAtTime(0, startTime);
          // 4.0 second slow warm swell attack
          padGain.gain.linearRampToValueAtTime(1.0, startTime + 4.0);
          padGain.gain.setValueAtTime(1.0, startTime + duration - 4.0);
          padGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
          padGain.connect(this.musicGainNode);

          const oscillators = chord.map((freq, idx) => {
            const osc = this.ctx!.createOscillator();
            const lowpass = this.ctx!.createBiquadFilter();
            
            // Alternating waveforms for rich harmonics
            osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
            osc.frequency.value = freq;
            
            lowpass.type = 'lowpass';
            // Cut high crispiness. During the day we raise lowpass slightly to let bright harmonics shine through.
            const cutFreq = isDay ? 420 + (idx * 50) : 280 + (idx * 40);
            lowpass.frequency.setValueAtTime(cutFreq, startTime);
            lowpass.Q.value = 1.0;
            
            osc.connect(lowpass);
            lowpass.connect(padGain);
            return osc;
          });

          oscillators.forEach(osc => osc.start(startTime));
          oscillators.forEach(osc => osc.stop(startTime + duration));

          this.musicTimerId = setTimeout(playNextChord, (duration - 3.0) * 1000); // Overlay next chord by 3 seconds
        };

        // Sparkling atmospheric bell chimes that sound like sweet wind chimes in the valley
        const playSparklingChime = () => {
          if (!this.isPlaying || !this.ctx || !this.musicGainNode) return;
          
          const isDay = AmbientAudio.activeHour >= 6.0 && AmbientAudio.activeHour < 18.0;

          // Tuned pentatonic frequencies from the clouds
          // Daytime bell chimes are in a higher, happier major pentatonic register (C5 - E6)
          const dayBellPitches = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51]; // C5, D5, E5, G5, A5, C6, D6, E6
          const nightBellPitches = [392.00, 440.00, 493.88, 587.33, 659.25, 783.99, 880.00, 987.77];   // G4, A4, B4, D5, E5, G5, A5, B5

          const pitches = isDay ? dayBellPitches : nightBellPitches;
          const pitch = pitches[Math.floor(Math.random() * pitches.length)];
          const startTime = this.ctx.currentTime;
          const duration = isDay ? 3.0 : 4.0;

          const chimeOsc = this.ctx.createOscillator();
          const overtoneOsc = this.ctx.createOscillator();
          const chimeFilter = this.ctx.createBiquadFilter();
          const chimeGain = this.ctx.createGain();

          chimeOsc.type = 'sine';
          chimeOsc.frequency.setValueAtTime(pitch, startTime);
          
          overtoneOsc.type = 'sine';
          overtoneOsc.frequency.setValueAtTime(pitch * 2.005, startTime); // Subtle metallic chime resonance tuning

          chimeFilter.type = 'bandpass';
          chimeFilter.frequency.setValueAtTime(pitch * 1.2, startTime);
          chimeFilter.Q.value = isDay ? 1.0 : 1.5; // let more bright harmonics pass in daytime

          // Pure chime amplitude profile
          chimeGain.gain.setValueAtTime(0, startTime);
          chimeGain.gain.linearRampToValueAtTime(isDay ? 0.35 : 0.25, startTime + 0.025); // sharper positive strike during day
          chimeGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

          chimeOsc.connect(chimeFilter);
          overtoneOsc.connect(chimeFilter);
          chimeFilter.connect(chimeGain);
          chimeGain.connect(this.musicGainNode);

          chimeOsc.start(startTime);
          chimeOsc.stop(startTime + duration);
          overtoneOsc.start(startTime);
          overtoneOsc.stop(startTime + duration);

          // Sparkle faster and more frequently in positive daytime (every 3 to 7 seconds),
          // more sparse and peaceful during night (every 6 to 14 seconds)
          const nextChimeMs = isDay ? (3000 + Math.random() * 4000) : (6000 + Math.random() * 8000);
          this.bellTimerId = setTimeout(playSparklingChime, nextChimeMs);
        };

        playNextChord();
        playSparklingChime();
      };

      this.isPlaying = true;
      modulateWind();
      triggerPop();
      triggerBirdSong();
      triggerAmbientMusic();
    } catch (e) {
      console.warn('Procedural synthesis failed or was blocked by the browser auto-play policy.', e);
    }
  }

  public static stop() {
    this.isPlaying = false;
    this.windGustIntensity = 0.0;
    this.gustState = 'none';
    this.gustTimer = 0;
    this.gustPeakStrength = 0.0;

    if (this.windTimerId) clearTimeout(this.windTimerId);
    if (this.fireTimerId) clearTimeout(this.fireTimerId);
    if (this.birdTimerId) clearTimeout(this.birdTimerId);
    if (this.musicTimerId) clearTimeout(this.musicTimerId);
    if (this.bellTimerId) clearTimeout(this.bellTimerId);

    if (this.windSource) {
      try {
        this.windSource.stop();
        this.windSource.disconnect();
      } catch (e) {}
      this.windSource = null;
    }

    if (this.windFilter) {
      try { this.windFilter.disconnect(); } catch (e) {}
      this.windFilter = null;
    }

    if (this.windGainNode) {
      try { this.windGainNode.disconnect(); } catch (e) {}
      this.windGainNode = null;
    }

    if (this.fireGainNode) {
      try { this.fireGainNode.disconnect(); } catch (e) {}
      this.fireGainNode = null;
    }

    if (this.musicGainNode) {
      try { this.musicGainNode.disconnect(); } catch (e) {}
      this.musicGainNode = null;
    }

    if (this.masterGain) {
      try { this.masterGain.disconnect(); } catch (e) {}
      this.masterGain = null;
    }

    if (this.analyser) {
      try { this.analyser.disconnect(); } catch (e) {}
      this.analyser = null;
    }
  }

  public static getFrequencyData(): Uint8Array | null {
    if (!this.ctx || !this.isPlaying || !this.analyser) return null;
    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    this.analyser.getByteFrequencyData(dataArray);
    return dataArray;
  }

  public static isAudioActive() {
    return this.isPlaying;
  }

  // Live real-time update of all volume settings from control sliders
  public static updateVolumes(
    master: number,
    wind: number,
    fire: number,
    birds: number,
    steps: number,
    music: number,
    hour?: number
  ) {
    this.masterVolume = master;
    this.windVolume = wind;
    this.fireVolume = fire;
    this.birdVolume = birds;
    this.footstepVolume = steps;
    this.musicVolume = music;
    if (hour !== undefined) {
      this.activeHour = hour;
    }

    if (this.ctx && this.isPlaying) {
      const now = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(master, now, 0.15);
      }
      if (this.windGainNode) {
        this.windGainNode.gain.setTargetAtTime(wind * 0.08, now, 0.15);
      }
      if (this.fireGainNode) {
        this.fireGainNode.gain.setTargetAtTime(fire * 0.024, now, 0.15);
      }
      if (this.musicGainNode) {
        this.musicGainNode.gain.setTargetAtTime(music * 0.12, now, 0.15);
      }
    }
  }

  // Generates organic footsteps (earth crunch and wooden floorboards squeaking)
  public static playFootstep(isBridge: boolean = false) {
    if (!this.isPlaying) return; // Only play steps if overall audio engine is running

    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AudioCtx();
      } catch (e) {
        return;
      }
    }

    if (this.ctx.state === 'suspended') {
      try {
        this.ctx.resume();
      } catch (e) {
        return;
      }
    }

    const context = this.ctx;
    const startTime = context.currentTime;

    // Connect everything to a dedicated path for steps, using masterGain if active
    const footstepGainNode = context.createGain();
    const volumeMultiplier = this.masterVolume * this.footstepVolume * 0.35; // Soft natural defaults
    footstepGainNode.gain.setValueAtTime(volumeMultiplier, startTime);
    
    // Wire panner for successive footstep alternating left-right placement
    let routingDestination: AudioNode = context.destination;
    
    // Alternating stereo panning creates realistic walking perspective!
    if (context.createStereoPanner) {
      try {
        const panner = context.createStereoPanner();
        this.stepCounter++;
        const panValue = this.stepCounter % 2 === 0 ? -0.22 : 0.22;
        panner.pan.setValueAtTime(panValue, startTime);
        panner.connect(this.masterGain || context.destination);
        routingDestination = panner;
      } catch (e) {
        routingDestination = this.masterGain || context.destination;
      }
    } else {
      routingDestination = this.masterGain || context.destination;
    }
    
    footstepGainNode.connect(routingDestination);

    // --- 1. DEEP EARTH IMPACT THUD (Sine Wave Lowpassed, Soft & Heavy) ---
    // Ground impact is extremely soft, using a clean low-frequency sine wave with rapid duration
    const thudOsc = context.createOscillator();
    const thudGain = context.createGain();
    const thudFilter = context.createBiquadFilter();

    thudOsc.type = 'sine';
    // Earth step uses 78Hz dropping to 22Hz. Bridge wood stepping uses a hollow elastic 52Hz thump.
    thudOsc.frequency.setValueAtTime(isBridge ? 52 : 78, startTime);
    thudOsc.frequency.exponentialRampToValueAtTime(15, startTime + 0.10);

    thudFilter.type = 'lowpass';
    thudFilter.frequency.setValueAtTime(isBridge ? 95 : 120, startTime);

    thudGain.gain.setValueAtTime(0.001, startTime);
    // Earth thumps are soft and organic; wood boards have more physical resonant bounce
    thudGain.gain.linearRampToValueAtTime(isBridge ? 0.32 : 0.18, startTime + 0.015);
    thudGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.095);

    thudOsc.connect(thudFilter);
    thudFilter.connect(thudGain);
    thudGain.connect(footstepGainNode);

    thudOsc.start(startTime);
    thudOsc.stop(startTime + 0.12);

    // --- 2. RUSTLING LEAF CRUSH / BRIDGE WOOD CREAK (Muffled White Noise) ---
    const crunchDuration = isBridge ? 0.14 : 0.20;
    const bufferSize = context.sampleRate * crunchDuration;
    const noiseBuffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const channelData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      channelData[i] = Math.random() * 2 - 1;
    }

    const noiseNode = context.createBufferSource();
    noiseNode.buffer = noiseBuffer;

    const crunchFilter = context.createBiquadFilter();
    crunchFilter.type = 'bandpass';
    // Forest dry leaves is a warm crisp crunch (centered around 1900Hz to 2400Hz) rather than an artificial static hiss.
    // Wooden deck crunching centered lower (750Hz to 1100Hz) indicating dense footboard drag.
    const centerFreq = isBridge ? 880 : 2100 + (Math.random() * 400 - 200);
    crunchFilter.frequency.setValueAtTime(centerFreq, startTime);
    crunchFilter.Q.value = isBridge ? 2.5 : 1.5;

    // Secondary lowpass filter for steps to avoid piercing treble hissed clicks
    const lowpassF = context.createBiquadFilter();
    lowpassF.type = 'lowpass';
    lowpassF.frequency.setValueAtTime(isBridge ? 1200 : 3800, startTime);

    const crunchGain = context.createGain();
    crunchGain.gain.setValueAtTime(0.001, startTime);

    if (isBridge) {
      // Wood creaking step profile
      crunchGain.gain.linearRampToValueAtTime(0.15, startTime + 0.02);
      crunchGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.135);
    } else {
      // Earth dry leaves sliding compress: multi-layered soft volume envelope
      crunchGain.gain.linearRampToValueAtTime(0.24, startTime + 0.025);
      crunchGain.gain.setValueAtTime(0.18, startTime + 0.06);
      crunchGain.gain.linearRampToValueAtTime(0.12, startTime + 0.11);
      crunchGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.195);
    }

    noiseNode.connect(crunchFilter);
    crunchFilter.connect(lowpassF);
    lowpassF.connect(crunchGain);
    crunchGain.connect(footstepGainNode);

    noiseNode.start(startTime);
    noiseNode.stop(startTime + crunchDuration);

    // --- 3. MICRO TWIG SPLITS (Subtle click elements) ---
    // Tiny, brittle wooden click spikes represent twigs snap under pressure in forest soil
    if (!isBridge) {
      const numTwigPops = 2 + Math.floor(Math.random() * 3); // 2 to 4 quiet snapping twigs
      for (let p = 0; p < numTwigPops; p++) {
        const popStart = startTime + 0.02 + Math.random() * 0.11;
        const popDuration = 0.006 + Math.random() * 0.012;

        const popOsc = context.createOscillator();
        const popGain = context.createGain();
        const popFilter = context.createBiquadFilter();

        popOsc.type = 'triangle';
        popOsc.frequency.setValueAtTime(750 + Math.random() * 1100, popStart);

        popFilter.type = 'highpass';
        popFilter.frequency.setValueAtTime(1400, popStart);

        popGain.gain.setValueAtTime(0.001, popStart);
        popGain.gain.linearRampToValueAtTime(0.05 + Math.random() * 0.06, popStart + popDuration * 0.1);
        popGain.gain.exponentialRampToValueAtTime(0.001, popStart + popDuration);

        popOsc.connect(popFilter);
        popFilter.connect(popGain);
        popGain.connect(footstepGainNode);

        popOsc.start(popStart);
        popOsc.stop(popStart + popDuration);
      }
    }
  }

  // Sparkling positive chime for picking up a leaf
  public static playCollectLeaf() {
    if (!this.ctx || !this.isPlaying || !this.masterGain) return;
    try {
      const startTime = this.ctx.currentTime;
      const duration = 0.6;
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const bandpass = this.ctx.createBiquadFilter();
      
      osc.type = 'sine';
      // Sparkling rising frequency (pentatonic C6 to E6 to G6 feel)
      osc.frequency.setValueAtTime(880.00, startTime); // A5
      osc.frequency.exponentialRampToValueAtTime(1567.98, startTime + 0.12); // G6
      osc.frequency.exponentialRampToValueAtTime(2093.00, startTime + 0.25); // C7
      
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(1500, startTime);
      bandpass.Q.value = 1.0;

      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.24, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      
      osc.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(this.masterGain);
      
      osc.start(startTime);
      osc.stop(startTime + duration);
    } catch (e) {
      // Ignore audio synthesis errors gracefully
    }
  }

  // Melodious triumphant arpeggio for completing a quest
  public static playQuestSuccess() {
    if (!this.ctx || !this.isPlaying || !this.masterGain) return;
    try {
      const startTime = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (C major arpeggio)
      const duration = 0.25;

      notes.forEach((pitch, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        const delay = i * 0.10;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(pitch, startTime + delay);

        gain.gain.setValueAtTime(0, startTime + delay);
        gain.gain.linearRampToValueAtTime(0.22, startTime + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + delay + duration);

        osc.connect(gain);
        gain.connect(this.masterGain!);

        osc.start(startTime + delay);
        osc.stop(startTime + delay + duration);
      });
    } catch (e) {
      // Ignore errors
    }
  }

  // Double high metal chime for shopping purchase feedback
  public static playShopPurchase() {
    if (!this.ctx || !this.isPlaying || !this.masterGain) return;
    try {
      const startTime = this.ctx.currentTime;
      
      // Coin-like cash register chime
      const times = [0, 0.08];
      const pitches = [1975.53, 2349.32]; // B6, D7

      times.forEach((delay, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        const filter = this.ctx!.createBiquadFilter();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(pitches[i], startTime + delay);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(pitches[i], startTime + delay);
        filter.Q.value = 4;

        gain.gain.setValueAtTime(0, startTime + delay);
        gain.gain.linearRampToValueAtTime(0.28, startTime + delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + delay + 0.35);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);

        osc.start(startTime + delay);
        osc.stop(startTime + delay + 0.4);
      });
    } catch (e) {
      // Ignore errors
    }
  }

  // Lowpass noise swoop + deep thump simulating a splash
  public static playWaterSplash() {
    if (!this.ctx || !this.isPlaying || !this.masterGain) return;
    try {
      const startTime = this.ctx.currentTime;

      // 1. Thump: deep pitch-drop sine wave
      const thumpOsc = this.ctx.createOscillator();
      const thumpGain = this.ctx.createGain();
      
      thumpOsc.type = 'sine';
      thumpOsc.frequency.setValueAtTime(130, startTime);
      thumpOsc.frequency.exponentialRampToValueAtTime(35, startTime + 0.22);

      thumpGain.gain.setValueAtTime(0.001, startTime);
      thumpGain.gain.linearRampToValueAtTime(0.4, startTime + 0.02);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);

      thumpOsc.connect(thumpGain);
      thumpGain.connect(this.masterGain);

      thumpOsc.start(startTime);
      thumpOsc.stop(startTime + 0.3);

      // 2. Splash rustle: bandpass noise swept downwards
      const duration = 0.35;
      const bufferSize = this.ctx.sampleRate * duration;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const chData = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        chData[i] = Math.random() * 2 - 1;
      }

      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(450, startTime);
      filter.frequency.exponentialRampToValueAtTime(150, startTime + duration);
      filter.Q.value = 1.8;

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, startTime);
      noiseGain.gain.linearRampToValueAtTime(0.35, startTime + 0.03);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      noiseSource.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.masterGain);

      noiseSource.start(startTime);
      noiseSource.stop(startTime + duration);
    } catch (e) {
      // Ignore errors
    }
  }
}

