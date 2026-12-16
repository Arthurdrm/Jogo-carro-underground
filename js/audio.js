/**
 * Motor de Áudio 100% offline (Web Audio API):
 * - Som de motor (RB26DETT Skyline, 2JZ Supra, V8 Charger, Rotativo RX-7, Tuner)
 * - Assobio de Turbo + Blow-Off Valve ("Pssshhh!" nas trocas de marcha)
 * - Chiado de pneu no Drift + Rugido do Nitro NOS + Batidas + Sirene Policial
 * - Rádio com 3 trilhas instrumentais embutidas (incluindo Tributo Tema GTA VI + Tributo NFSU2)
 *   + Suporte a arquivos MP3/WAV/OGG locais do usuário!
 */

const BUILTIN_TRACKS = [
  {
    id: 'gta6_tribute',
    title: 'Long Road to Vice (Tributo GTA VI)',
    artist: 'Rádio Bayview FM • 124 BPM',
    bpm: 124,
    // Progressão energética classic-rock / synth-rock inspirada no clima do trailer de GTA 6
    bass: [57, 57, 57, 57, 62, 62, 64, 64, 57, 57, 57, 57, 54, 54, 52, 52],
    lead: [
      69, 0, 73, 76, 73, 0, 69, 0,
      74, 0, 76, 78, 76, 0, 73, 0,
      69, 73, 76, 81, 78, 76, 73, 0,
      74, 73, 71, 69, 71, 0, 69, 0,
    ],
    chords: [
      [57, 61, 64], [57, 61, 64], [62, 66, 69], [64, 68, 71],
      [57, 61, 64], [57, 61, 64], [54, 57, 61], [52, 56, 59],
    ],
    style: 'rock_synth',
  },
  {
    id: 'nfsu2_tribute',
    title: 'Underground Nights (Tributo NFSU2)',
    artist: 'Bayview Street Beats • 110 BPM',
    bpm: 110,
    // Groove noturno sombrio estilo Underground 2 (Em / C / D / Bm)
    bass: [40, 0, 40, 43, 45, 0, 43, 40, 36, 0, 36, 38, 38, 0, 43, 42],
    lead: [
      64, 0, 67, 0, 71, 0, 67, 64,
      62, 0, 64, 67, 64, 0, 59, 0,
      60, 0, 64, 0, 67, 0, 64, 62,
      59, 0, 62, 64, 62, 0, 59, 0,
    ],
    chords: [
      [52, 55, 59], [52, 55, 59], [48, 52, 55], [50, 54, 57],
      [52, 55, 59], [55, 59, 62], [48, 52, 55], [47, 50, 54],
    ],
    style: 'underground',
  },
  {
    id: 'skyline_phonk',
    title: 'Midnight R34 Drift (Synthwave)',
    artist: 'Tokyo Bay FM • 130 BPM',
    bpm: 130,
    // Synthwave / Phonk noturno para drift no Skyline
    bass: [45, 45, 48, 45, 41, 41, 43, 41, 45, 45, 52, 48, 43, 43, 40, 43],
    lead: [
      69, 0, 72, 0, 76, 72, 69, 0,
      65, 0, 69, 0, 72, 69, 67, 0,
      69, 72, 76, 79, 76, 72, 69, 67,
      64, 0, 67, 69, 67, 0, 64, 0,
    ],
    chords: [
      [57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62],
      [57, 60, 64], [60, 64, 67], [55, 59, 62], [52, 55, 59],
    ],
    style: 'synthwave',
  },
];

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.muted = false;
    this.sfxVolume = 0.72;
    this.musicVolume = 0.48;

    // Nós de efeitos do carro
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;

    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;

    this.turboOsc = null;
    this.turboGain = null;

    this.tireNoise = null;
    this.tireFilter = null;
    this.tireGain = null;

    this.nitroNoise = null;
    this.nitroFilter = null;
    this.nitroGain = null;

    this.sirenOsc = null;
    this.sirenGain = null;

    this.noiseBuffer = null;
    this.currentEngineType = 'rb26';

    // Estado do Rádio (embutidas + MP3 locais)
    this.tracks = BUILTIN_TRACKS.map(t => ({ ...t, kind: 'builtin' }));
    this.currentTrackIdx = 0; // Começa no Tributo Tema GTA VI!
    this.musicPlaying = true;
    this.seqStep = 0;
    this.seqTimer = 0;

    // Player HTMLAudio para MP3 locais carregados pelo usuário
    this.htmlAudio = new Audio();
    this.htmlAudio.loop = false;
    this.htmlAudio.volume = this.musicVolume;
    this.htmlAudio.addEventListener('ended', () => this.nextTrack());

    this.onTrackChange = null;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 1.0;
    this.masterGain.connect(this.ctx.destination);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxVolume;
    this.sfxGain.connect(this.masterGain);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVolume;
    this.musicGain.connect(this.masterGain);

    // Buffer de ruído branco compartilhado (pneus, nitro, blow-off, bateria)
    const sr = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, sr * 2, sr);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // 1. Motor (2 osciladores misturados passando por filtro dinâmico)
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2.type = 'triangle';

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 420;
    this.engineFilter.Q.value = 2.8;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);

    this.engineOsc1.start();
    this.engineOsc2.start();

    // 2. Assobio de Turbo (Turbo Spool)
    this.turboOsc = this.ctx.createOscillator();
    this.turboOsc.type = 'sine';
    this.turboOsc.frequency.value = 900;
    this.turboGain = this.ctx.createGain();
    this.turboGain.gain.value = 0;
    this.turboOsc.connect(this.turboGain);
    this.turboGain.connect(this.sfxGain);
    this.turboOsc.start();

    // 3. Chiado de Pneus no Drift
    this.tireNoise = this.ctx.createBufferSource();
    this.tireNoise.buffer = this.noiseBuffer;
    this.tireNoise.loop = true;
    this.tireFilter = this.ctx.createBiquadFilter();
    this.tireFilter.type = 'bandpass';
    this.tireFilter.frequency.value = 1350;
    this.tireFilter.Q.value = 5.5;
    this.tireGain = this.ctx.createGain();
    this.tireGain.gain.value = 0;
    this.tireNoise.connect(this.tireFilter);
    this.tireFilter.connect(this.tireGain);
    this.tireGain.connect(this.sfxGain);
    this.tireNoise.start();

    // 4. Rugido do Nitro NOS
    this.nitroNoise = this.ctx.createBufferSource();
    this.nitroNoise.buffer = this.noiseBuffer;
    this.nitroNoise.loop = true;
    this.nitroFilter = this.ctx.createBiquadFilter();
    this.nitroFilter.type = 'bandpass';
    this.nitroFilter.frequency.value = 480;
    this.nitroFilter.Q.value = 1.2;
    this.nitroGain = this.ctx.createGain();
    this.nitroGain.gain.value = 0;
    this.nitroNoise.connect(this.nitroFilter);
    this.nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.sfxGain);
    this.nitroNoise.start();

    // 5. Sirene Policial
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 650;
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.sfxGain);
    this.sirenOsc.start();

    this.initialized = true;
    this.notifyTrackUI();
  }

  setEngineType(type) {
    this.currentEngineType = type || 'rb26';
  }

  // Som icônico de válvula Blow-Off do Skyline R34 ("Pssshhh / Tsu-tsu-tsu")
  playBlowOff() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.24);
    filter.Q.value = 4.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.28);
  }

  playImpact(strength = 0.6) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 0.25);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.65, 0.2 + strength * 0.45), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.3);
  }

  playBeep(freq = 660, duration = 0.14) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  updateCarAudio(dt, time, physics, policeSystem, isPausedOrGarage) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;

    if (this.muted || isPausedOrGarage) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.turboGain.gain.setTargetAtTime(0, now, 0.08);
      this.tireGain.gain.setTargetAtTime(0, now, 0.08);
      this.nitroGain.gain.setTargetAtTime(0, now, 0.08);
      this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
    } else {
      // Timbre por tipo de motor
      let baseMult = 1.0;
      let harmMult = 1.5;
      if (this.currentEngineType === 'v8') { baseMult = 0.72; harmMult = 1.25; }
      else if (this.currentEngineType === 'rotary') { baseMult = 1.32; harmMult = 2.0; }
      else if (this.currentEngineType === '2jz') { baseMult = 1.06; harmMult = 1.5; }
      else if (this.currentEngineType === 'vtec') { baseMult = 1.20; harmMult = 1.5; }
      else { baseMult = 1.02; harmMult = 1.5; } // RB26DETT Skyline!

      const rpmNorm = Math.max(0, Math.min(1, (physics.rpm - 1000) / 8000));
      const f1 = (54 + rpmNorm * 195) * baseMult;
      const f2 = f1 * harmMult;

      this.engineOsc1.frequency.setTargetAtTime(f1, now, 0.03);
      this.engineOsc2.frequency.setTargetAtTime(f2, now, 0.03);
      this.engineFilter.frequency.setTargetAtTime(240 + rpmNorm * 1550 + physics.throttle * 480, now, 0.04);

      const engVol = 0.08 + physics.throttle * 0.11 + rpmNorm * 0.08;
      this.engineGain.gain.setTargetAtTime(engVol, now, 0.04);

      // Turbo spool (assobio agudo crescente ao acelerar em alto RPM)
      const turboIntensity = Math.max(0, (rpmNorm - 0.35) * physics.throttle);
      this.turboOsc.frequency.setTargetAtTime(1100 + rpmNorm * 2600, now, 0.05);
      this.turboGain.gain.setTargetAtTime(turboIntensity * 0.055, now, 0.06);

      // Blow-off valve nas trocas de marcha ou soltando o pé
      if (physics.justShiftedUp || physics.justReleasedThrottle) {
        this.playBlowOff();
      }

      // Chiado de pneu no drift ou frenagem brusca
      const tireIntensity = physics.isDrifting
        ? Math.min(1, (physics.driftAngleDeg - 10) / 35)
        : (physics.handbrake && physics.speedKmh > 25 ? 0.55 : 0);
      this.tireFilter.frequency.setTargetAtTime(1150 + Math.sin(time * 22) * 160, now, 0.04);
      this.tireGain.gain.setTargetAtTime(tireIntensity * 0.14, now, 0.05);

      // Nitro NOS
      this.nitroGain.gain.setTargetAtTime(physics.nitroActive ? 0.24 : 0, now, 0.05);
      this.nitroFilter.frequency.setTargetAtTime(physics.nitroActive ? 560 + Math.sin(time * 30) * 110 : 300, now, 0.05);

      // Sirene policial quando em perseguição
      if (policeSystem && policeSystem.chaseActive) {
        const proximity = Math.max(0.08, 1 - policeSystem.nearestPoliceDist / 160);
        const sirenFreq = 620 + Math.sin(time * 6.5) * 260;
        this.sirenOsc.frequency.setTargetAtTime(sirenFreq, now, 0.03);
        this.sirenGain.gain.setTargetAtTime(proximity * 0.13, now, 0.06);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    // Sequenciador musical das faixas embutidas (quando a faixa atual é builtin e música está tocando)
    this.updateMusicSequencer(dt);
  }

  updateMusicSequencer(dt) {
    if (!this.initialized || this.muted || !this.musicPlaying) return;
    const track = this.tracks[this.currentTrackIdx];
    if (!track || track.kind !== 'builtin') return;

    const stepDuration = (60 / track.bpm) / 2; // Colcheia (8th note)
    this.seqTimer += dt;
    if (this.seqTimer >= stepDuration) {
      this.seqTimer -= stepDuration;
      this.triggerMusicStep(track, this.seqStep);
      this.seqStep = (this.seqStep + 1) % 32;
    }
  }

  triggerMusicStep(track, step) {
    const now = this.ctx.currentTime;
    const stepDur = (60 / track.bpm) / 2;

    // 1. Bateria (Kick, Snare, Hi-Hat)
    const beatInBar = step % 8;
    const playKick = track.style === 'rock_synth'
      ? (beatInBar === 0 || beatInBar === 3 || beatInBar === 4)
      : (beatInBar === 0 || beatInBar === 4 || (track.style === 'underground' && beatInBar === 6));
    const playSnare = (beatInBar === 2 || beatInBar === 6);

    if (playKick) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      g.gain.setValueAtTime(0.38, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    if (playSnare) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.value = 950;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.musicGain);
      src.start(now);
      src.stop(now + 0.14);
    }

    // Hi-hat constante
    {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.value = 6200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(step % 2 === 0 ? 0.055 : 0.03, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.musicGain);
      src.start(now);
      src.stop(now + 0.05);
    }

    // 2. Baixo
    const bassNote = track.bass[step % track.bass.length];
    if (bassNote > 0) {
      const osc = this.ctx.createOscillator();
      osc.type = track.style === 'rock_synth' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(bassNote - 12), now);
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = track.style === 'rock_synth' ? 520 : 340;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 0.92);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + stepDur);
    }

    // 3. Acordes de guitarra/pad a cada 4 steps
    if (step % 4 === 0) {
      const chord = track.chords[Math.floor(step / 4) % track.chords.length];
      for (const n of chord) {
        const osc = this.ctx.createOscillator();
        osc.type = track.style === 'rock_synth' ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(n), now);
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = track.style === 'rock_synth' ? 1400 : 950;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.055, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 3.6);
        osc.connect(flt);
        flt.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + stepDur * 3.8);
      }
    }

    // 4. Melodia principal / Riff
    const leadNote = track.lead[step % track.lead.length];
    if (leadNote > 0) {
      const osc = this.ctx.createOscillator();
      osc.type = track.style === 'synthwave' ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(leadNote), now);
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(2200, now);
      flt.frequency.exponentialRampToValueAtTime(750, now + stepDur * 0.9);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.085, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 0.95);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + stepDur);
    }
  }

  // --- Controles do Rádio ---

  addLocalMp3Files(fileList) {
    if (!fileList || !fileList.length) return;
    let firstAddedIdx = -1;
    for (const file of fileList) {
      const url = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      const idx = this.tracks.length;
      this.tracks.push({
        id: `local_${Date.now()}_${idx}`,
        kind: 'local',
        title: cleanName,
        artist: 'MP3 Local do Usuário',
        url,
      });
      if (firstAddedIdx === -1) firstAddedIdx = idx;
    }
    if (firstAddedIdx !== -1) {
      this.selectTrack(firstAddedIdx);
    }
  }

  selectTrack(index) {
    this.currentTrackIdx = (index + this.tracks.length) % this.tracks.length;
    this.seqStep = 0;
    this.seqTimer = 0;

    const track = this.tracks[this.currentTrackIdx];
    this.htmlAudio.pause();
    if (track.kind === 'local') {
      this.htmlAudio.src = track.url;
      this.htmlAudio.volume = this.muted ? 0 : this.musicVolume;
      if (this.musicPlaying) {
        this.htmlAudio.play().catch(() => {});
      }
    }
    this.notifyTrackUI();
  }

  nextTrack() {
    this.selectTrack(this.currentTrackIdx + 1);
  }

  prevTrack() {
    this.selectTrack(this.currentTrackIdx - 1);
  }

  toggleMusic() {
    this.musicPlaying = !this.musicPlaying;
    const track = this.tracks[this.currentTrackIdx];
    if (track && track.kind === 'local') {
      if (this.musicPlaying && !this.muted) this.htmlAudio.play().catch(() => {});
      else this.htmlAudio.pause();
    }
    this.notifyTrackUI();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : 1;
    }
    this.htmlAudio.volume = this.muted ? 0 : this.musicVolume;
    this.notifyTrackUI();
  }

  setMusicVolume(val) {
    this.musicVolume = Math.max(0, Math.min(1, val));
    if (this.musicGain) this.musicGain.gain.value = this.musicVolume;
    this.htmlAudio.volume = this.muted ? 0 : this.musicVolume;
  }

  getCurrentTrack() {
    return this.tracks[this.currentTrackIdx];
  }

  notifyTrackUI() {
    if (this.onTrackChange) {
      this.onTrackChange(this.getCurrentTrack(), this.musicPlaying, this.muted);
    }
  }
}
