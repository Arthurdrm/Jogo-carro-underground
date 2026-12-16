/**
 * Motor de Áudio 100% offline (Web Audio API):
 * - Som realista de motor (RB26DETT Skyline, 2JZ Supra, V8 Charger, Rotativo RX-7, Tuner)
 * - Assobio de Turbo + Blow-Off Valve ("Pssshhh!") + Estouro Backfire no escapamento
 * - Chiado de pneu no Drift + Rugido do Nitro NOS + Batidas + Sirene Policial
 * - Rádio com 3 trilhas instrumentais ricas:
 *     1. Flower in a Hurricane — 80s French Electro Tribute (vibe Justice + Tame Impala)
 *     2. Underground Nights — Tributo NFSU2
 *     3. Midnight R34 Drift — Synthwave
 * - Detecção automática de MP3 local em ./musicas/flower-in-a-hurricane.mp3
 *   + Carregamento via botão "+ MP3" ou Arrastar e Soltar (Drag & Drop) na janela!
 */

const BUILTIN_TRACKS = [
  {
    id: 'flower_hurricane_tribute',
    title: 'Flower in a Hurricane (Tributo 80s Synth)',
    artist: 'Vice Radio FM • Estilo Justice / Tame Impala',
    bpm: 118,
    // Progressão cinematográfica 80s electro-psych (F#m -> D -> A -> E)
    bass: [
      42, 54, 42, 54, 42, 54, 45, 42,
      38, 50, 38, 50, 38, 50, 40, 38,
      45, 57, 45, 57, 45, 57, 49, 45,
      40, 52, 40, 52, 40, 52, 44, 40,
    ],
    lead: [
      73, 0, 76, 78, 76, 0, 73, 69,
      74, 0, 76, 78, 81, 0, 78, 0,
      76, 0, 73, 76, 81, 78, 76, 73,
      71, 0, 73, 76, 73, 0, 71, 0,
    ],
    chords: [
      [54, 57, 61, 64], [54, 57, 61, 64],
      [50, 54, 57, 61], [50, 54, 57, 61],
      [57, 61, 64, 68], [57, 61, 64, 68],
      [52, 56, 59, 64], [52, 56, 59, 64],
    ],
    style: 'french_electro',
  },
  {
    id: 'nfsu2_tribute',
    title: 'Underground Nights (Tributo NFSU2)',
    artist: 'Bayview Street Beats • 110 BPM',
    bpm: 110,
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
    this.sfxVolume = 0.75;
    this.musicVolume = 0.50;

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

    this.tracks = BUILTIN_TRACKS.map(t => ({ ...t, kind: 'builtin' }));
    this.currentTrackIdx = 0;
    this.musicPlaying = true;
    this.seqStep = 0;
    this.seqTimer = 0;

    this.htmlAudio = new Audio();
    this.htmlAudio.loop = false;
    this.htmlAudio.volume = this.musicVolume;
    this.htmlAudio.addEventListener('ended', () => this.nextTrack());

    this.onTrackChange = null;
    this.checkedLocalFolder = false;
  }

  // Verifica automaticamente se o usuário colocou o MP3 real em ./musicas/flower-in-a-hurricane.mp3
  async probeLocalCustomTrack() {
    if (this.checkedLocalFolder) return;
    this.checkedLocalFolder = true;
    const candidates = [
      { url: './musicas/flower-in-a-hurricane.mp3', title: 'GTA 6 — Flower in a Hurricane', artist: 'MP3 Local (./musicas/)' },
      { url: './musicas/gta6.mp3', title: 'GTA 6 — Tema Local', artist: 'MP3 Local (./musicas/)' },
    ];
    for (const c of candidates) {
      try {
        const res = await fetch(c.url, { method: 'HEAD' });
        if (res.ok) {
          this.tracks.unshift({
            id: `folder_${Date.now()}`,
            kind: 'local',
            title: c.title,
            artist: c.artist,
            url: c.url,
          });
          this.selectTrack(0);
          return;
        }
      } catch {
        // Sem arquivo local na pasta musicas/, segue com o tributo sintetizado
      }
    }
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

    const sr = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, sr * 2, sr);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // 1. Motor
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2.type = 'triangle';

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 440;
    this.engineFilter.Q.value = 2.8;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);

    this.engineOsc1.start();
    this.engineOsc2.start();

    // 2. Turbo Spool
    this.turboOsc = this.ctx.createOscillator();
    this.turboOsc.type = 'sine';
    this.turboOsc.frequency.value = 950;
    this.turboGain = this.ctx.createGain();
    this.turboGain.gain.value = 0;
    this.turboOsc.connect(this.turboGain);
    this.turboGain.connect(this.sfxGain);
    this.turboOsc.start();

    // 3. Chiado de Pneus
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

    // 4. Nitro NOS
    this.nitroNoise = this.ctx.createBufferSource();
    this.nitroNoise.buffer = this.noiseBuffer;
    this.nitroNoise.loop = true;
    this.nitroFilter = this.ctx.createBiquadFilter();
    this.nitroFilter.type = 'bandpass';
    this.nitroFilter.frequency.value = 520;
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
    this.probeLocalCustomTrack();
  }

  setEngineType(type) {
    this.currentEngineType = type || 'rb26';
  }

  // Blow-Off Valve ("Pssshhh!") + opcional Backfire estalado no escapamento!
  playBlowOff(withBackfire = false) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3600, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.25);
    filter.Q.value = 4.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.28);

    // Estouro grave/seco de backfire no escapamento (Skyline R34!)
    if (withBackfire) {
      const pop = this.ctx.createBufferSource();
      pop.buffer = this.noiseBuffer;
      const pf = this.ctx.createBiquadFilter();
      pf.type = 'lowpass';
      pf.frequency.setValueAtTime(520, now);
      pf.frequency.exponentialRampToValueAtTime(110, now + 0.12);
      const pg = this.ctx.createGain();
      pg.gain.setValueAtTime(0.42, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      pop.connect(pf);
      pf.connect(pg);
      pg.connect(this.sfxGain);
      pop.start(now);
      pop.stop(now + 0.16);
    }
  }

  playImpact(strength = 0.6) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(85, now + 0.26);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.68, 0.2 + strength * 0.48), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.30);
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
      let baseMult = 1.0;
      let harmMult = 1.5;
      if (this.currentEngineType === 'v8') { baseMult = 0.72; harmMult = 1.25; }
      else if (this.currentEngineType === 'rotary') { baseMult = 1.32; harmMult = 2.0; }
      else if (this.currentEngineType === '2jz') { baseMult = 1.06; harmMult = 1.5; }
      else if (this.currentEngineType === 'vtec') { baseMult = 1.20; harmMult = 1.5; }
      else { baseMult = 1.02; harmMult = 1.5; }

      const rpmNorm = Math.max(0, Math.min(1, (physics.rpm - 1000) / 8000));
      const f1 = (54 + rpmNorm * 198) * baseMult;
      const f2 = f1 * harmMult;

      this.engineOsc1.frequency.setTargetAtTime(f1, now, 0.03);
      this.engineOsc2.frequency.setTargetAtTime(f2, now, 0.03);
      this.engineFilter.frequency.setTargetAtTime(240 + rpmNorm * 1650 + physics.throttle * 520, now, 0.04);

      const engVol = 0.08 + physics.throttle * 0.11 + rpmNorm * 0.08;
      this.engineGain.gain.setTargetAtTime(engVol, now, 0.04);

      const turboIntensity = Math.max(0, (rpmNorm - 0.32) * physics.throttle);
      this.turboOsc.frequency.setTargetAtTime(1120 + rpmNorm * 2650, now, 0.05);
      this.turboGain.gain.setTargetAtTime(turboIntensity * 0.058, now, 0.06);

      if (physics.justShiftedUp) {
        this.playBlowOff(true);
      } else if (physics.justReleasedThrottle) {
        this.playBlowOff(false);
      }

      const tireIntensity = physics.isDrifting
        ? Math.min(1, (physics.driftAngleDeg - 10) / 35)
        : (physics.handbrake && physics.speedKmh > 25 ? 0.55 : 0);
      this.tireFilter.frequency.setTargetAtTime(1160 + Math.sin(time * 22) * 160, now, 0.04);
      this.tireGain.gain.setTargetAtTime(tireIntensity * 0.14, now, 0.05);

      this.nitroGain.gain.setTargetAtTime(physics.nitroActive ? 0.26 : 0, now, 0.05);
      this.nitroFilter.frequency.setTargetAtTime(physics.nitroActive ? 580 + Math.sin(time * 32) * 120 : 300, now, 0.05);

      if (policeSystem && policeSystem.chaseActive) {
        const proximity = Math.max(0.08, 1 - policeSystem.nearestPoliceDist / 160);
        const sirenFreq = 620 + Math.sin(time * 6.5) * 260;
        this.sirenOsc.frequency.setTargetAtTime(sirenFreq, now, 0.03);
        this.sirenGain.gain.setTargetAtTime(proximity * 0.13, now, 0.06);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    this.updateMusicSequencer(dt);
  }

  updateMusicSequencer(dt) {
    if (!this.initialized || this.muted || !this.musicPlaying) return;
    const track = this.tracks[this.currentTrackIdx];
    if (!track || track.kind !== 'builtin') return;

    const stepDuration = (60 / track.bpm) / 2;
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
    const beatInBar = step % 8;

    // 1. Bateria eletrônica / French Electro gorda
    const playKick = track.style === 'french_electro'
      ? (beatInBar === 0 || beatInBar === 2 || beatInBar === 4 || beatInBar === 6) // Four-on-the-floor Justice!
      : (beatInBar === 0 || beatInBar === 4 || (track.style === 'underground' && beatInBar === 6));
    const playSnare = (beatInBar === 2 || beatInBar === 6);

    if (playKick) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.13);
      g.gain.setValueAtTime(track.style === 'french_electro' ? 0.42 : 0.36, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.20);
    }

    if (playSnare) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 1400;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.20, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.musicGain);
      src.start(now);
      src.stop(now + 0.18);
    }

    // Hi-hat cintilante
    {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.value = 6800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(step % 2 === 1 ? 0.06 : 0.025, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.musicGain);
      src.start(now);
      src.stop(now + 0.055);
    }

    // 2. Baixo Analógico (duplo detuned no estilo Justice / French Electro!)
    const bassNote = track.bass[step % track.bass.length];
    if (bassNote > 0) {
      const freq = midiToFreq(bassNote);
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(track.style === 'french_electro' ? 850 : 420, now);
      flt.frequency.exponentialRampToValueAtTime(220, now + stepDur * 0.9);
      flt.Q.value = 3.0;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 0.94);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + stepDur);
    }

    // 3. Pads psicodélicos 80s (Tame Impala / Synth-pop com leve chorus/detune)
    if (step % 4 === 0) {
      const chord = track.chords[Math.floor(step / 4) % track.chords.length];
      for (const n of chord) {
        for (const detune of [-7, 7]) {
          const osc = this.ctx.createOscillator();
          osc.type = track.style === 'french_electro' ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(midiToFreq(n), now);
          osc.detune.value = detune;

          const flt = this.ctx.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.value = track.style === 'french_electro' ? 1250 : 920;

          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.036, now + 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 3.8);

          osc.connect(flt);
          flt.connect(g);
          g.connect(this.musicGain);
          osc.start(now);
          osc.stop(now + stepDur * 3.9);
        }
      }
    }

    // 4. Melodia Lead 80s cintilante
    const leadNote = track.lead[step % track.lead.length];
    if (leadNote > 0) {
      const osc = this.ctx.createOscillator();
      osc.type = track.style === 'french_electro' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(leadNote), now);

      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(2600, now);
      flt.frequency.exponentialRampToValueAtTime(900, now + stepDur * 0.9);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 0.96);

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

  nextTrack() { this.selectTrack(this.currentTrackIdx + 1); }
  prevTrack() { this.selectTrack(this.currentTrackIdx - 1); }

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
    if (this.masterGain) this.masterGain.gain.value = this.muted ? 0 : 1;
    this.htmlAudio.volume = this.muted ? 0 : this.musicVolume;
    this.notifyTrackUI();
  }

  getCurrentTrack() { return this.tracks[this.currentTrackIdx]; }

  notifyTrackUI() {
    if (this.onTrackChange) {
      this.onTrackChange(this.getCurrentTrack(), this.musicPlaying, this.muted);
    }
  }
}
