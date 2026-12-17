import * as THREE from '../vendor/three/three.module.min.js';
import { EffectComposer } from '../vendor/three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/three/addons/postprocessing/OutputPass.js';

import { createNightEnvironment } from './environment.js';
import { getCarById } from './cars-data.js';
import { buildPlayerCarMesh } from './car-builder.js';
import { buildNightCity } from './city.js';
import { CarPhysics } from './physics.js';
import { ParticleSystem } from './particles.js';
import { TrafficAndPoliceSystem } from './traffic-police.js';
import { EventManager, EVENT_DEFS } from './events.js';
import { GarageController, loadSave, persistSave } from './garage.js';
import { AudioEngine } from './audio.js';
import { HudController } from './hud.js';

// --- Inicialização do Renderizador PBR + Sombras + UnrealBloomPass ---
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040712);
scene.fog = new THREE.FogExp2(0x080e22, 0.0024);

// Environment Map PBR noturno: dá reflexos metálicos reais no Skyline, vidros e poças de chuva!
scene.environment = createNightEnvironment(renderer);
scene.environmentIntensity = 1.65;

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.3, 1400);

// Pós-processamento Cinematográfico (Glow Neon Autêntico sem lavar os prédios!)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.38, // strength calibrado: realça faróis/lanternas/neon com nitidez
  0.35, // radius
  0.96  // threshold alto: somente luzes HDR brilham, preservando o realismo das texturas!
);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

let bloomEnabled = true;

// Iluminação noturna fotorrealista + Luz direcional com sombra suave
const hemiLight = new THREE.HemisphereLight(0x88b4ee, 0x161b26, 0.92);
scene.add(hemiLight);

const moonLight = new THREE.DirectionalLight(0xd8eaff, 1.55);
moonLight.position.set(80, 140, -70);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
moonLight.shadow.camera.near = 10;
moonLight.shadow.camera.far = 320;
const d = 32;
moonLight.shadow.camera.left = -d;
moonLight.shadow.camera.right = d;
moonLight.shadow.camera.top = d;
moonLight.shadow.camera.bottom = -d;
moonLight.shadow.bias = -0.0005;
scene.add(moonLight);
scene.add(moonLight.target);

const fillLight = new THREE.DirectionalLight(0x4a77b5, 0.55);
fillLight.position.set(-140, 80, 140);
scene.add(fillLight);

// --- Sistemas do Jogo ---
const save = loadSave();
const city = buildNightCity(scene);
const physics = new CarPhysics();
const particles = new ParticleSystem(scene);
const trafficPolice = new TrafficAndPoliceSystem(scene);
const eventManager = new EventManager(scene);
const audio = new AudioEngine();
const hud = new HudController();

let playerCarBuilt = null;
let currentCarDef = getCarById(save.selectedCarId);

function applyPlayerCar(carId, config) {
  if (playerCarBuilt) {
    scene.remove(playerCarBuilt.root);
  }
  currentCarDef = getCarById(carId);
  playerCarBuilt = buildPlayerCarMesh(carId, config, { isPlayer: true });
  scene.add(playerCarBuilt.root);
  audio.setEngineType(currentCarDef.engineSound);
}

applyPlayerCar(save.selectedCarId, save.carConfigs[save.selectedCarId]);

const garage = new GarageController(scene, save, (carId, config) => {
  applyPlayerCar(carId, config);
  if (playerCarBuilt) playerCarBuilt.root.visible = true;
});

// --- Estado Geral ---
let gameMode = 'menu';
let cameraMode = 0;
let cameraPos = new THREE.Vector3(0, 5, 85);
let cameraLook = new THREE.Vector3(0, 1, 75);
let cameraShake = 0;
let menuOrbitAngle = -0.78; // Ângulo inicial 3/4 dianteiro/lateral do Skyline R34!
let lastCountdownShown = 0;

// --- Controles (Teclado + Gamepad) ---
const keys = {};
window.addEventListener('keydown', e => {
  const code = e.code;
  keys[code] = true;

  if (gameMode !== 'playing') {
    if (code === 'Escape' && gameMode === 'garage') closeGarage();
    return;
  }

  if (code === 'KeyC') {
    cameraMode = (cameraMode + 1) % 3;
    const names = ['Câmera Perseguição', 'Câmera Cinematográfica', 'Câmera Capô'];
    hud.showToast(names[cameraMode], '#00d4ff', 1.6);
  } else if (code === 'KeyG') {
    if (!eventManager.activeEvent) {
      openGarage();
    } else {
      hud.showToast('Finalize ou cancele o evento (ESC) para entrar na Garagem!', '#ff8800', 2.2);
    }
  } else if (code === 'KeyM') {
    toggleEventMenu();
  } else if (code === 'KeyE') {
    const nearby = eventManager.getNearbyTrigger(physics.x, physics.z);
    if (nearby) {
      startEventById(nearby.id);
    } else if (Math.hypot(physics.x - city.garageSpotPos.x, physics.z - city.garageSpotPos.z) < 12) {
      openGarage();
    } else {
      toggleEventMenu();
    }
  } else if (code === 'KeyP') {
    if (!eventManager.activeEvent) {
      if (!trafficPolice.chaseActive) {
        trafficPolice.triggerChase(1);
        hud.showToast('🚨 PERSEGUIÇÃO POLICIAL INICIADA! FUJA OU USE NITRO!', '#ff2244', 3.0);
      } else {
        hud.showToast('A polícia já está na sua cola!', '#ff8800', 1.8);
      }
    }
  } else if (code === 'KeyR') {
    const snapX = Math.round(physics.x / 150) * 150 + 75;
    physics.reset(Math.max(-375, Math.min(375, snapX)), physics.z, 0);
    hud.showToast('Carro reposicionado na avenida!', '#00d4ff', 1.6);
  } else if (code === 'KeyN') {
    audio.nextTrack();
  } else if (code === 'Escape') {
    const evModal = document.getElementById('events-modal');
    const resModal = document.getElementById('result-modal');
    if (!evModal.classList.contains('hidden')) {
      evModal.classList.add('hidden');
    } else if (!resModal.classList.contains('hidden')) {
      resModal.classList.add('hidden');
    } else if (eventManager.activeEvent) {
      eventManager.cancelEvent();
      hud.setCountdown(null);
      hud.showToast('Evento cancelado — Voltando ao Modo Livre.', '#ffaa00', 2.0);
    }
  }
});

window.addEventListener('keyup', e => {
  keys[e.code] = false;
});

// Suporte a Arrastar & Soltar (Drag & Drop) de arquivos MP3 em qualquer lugar da janela!
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => {
  e.preventDefault();
  const files = Array.from(e.dataTransfer?.files || []).filter(f =>
    f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a)$/i.test(f.name)
  );
  if (files.length > 0) {
    audio.init();
    audio.addLocalMp3Files(files);
    hud.showToast(`🎵 ${files[0].name} tocando no Rádio!`, '#00ff88', 3.0);
  }
});

function readInput() {
  const input = {
    up: !!(keys['KeyW'] || keys['ArrowUp']),
    down: !!(keys['KeyS'] || keys['ArrowDown']),
    left: !!(keys['KeyA'] || keys['ArrowLeft']),
    right: !!(keys['KeyD'] || keys['ArrowRight']),
    handbrake: !!keys['Space'],
    nitro: !!(keys['ShiftLeft'] || keys['ShiftRight']),
    analogSteer: 0,
  };

  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const pad of pads) {
    if (!pad) continue;
    if (Math.abs(pad.axes[0]) > 0.14) input.analogSteer = -pad.axes[0];
    if (pad.buttons[7]?.pressed || pad.buttons[0]?.pressed) input.up = true;
    if (pad.buttons[6]?.pressed) input.down = true;
    if (pad.buttons[1]?.pressed || pad.buttons[2]?.pressed) input.handbrake = true;
    if (pad.buttons[4]?.pressed || pad.buttons[5]?.pressed || pad.buttons[3]?.pressed) input.nitro = true;
    break;
  }
  return input;
}

// --- Fluxo de UI ---
function enterGameMode(startAction = 'freeroam') {
  audio.init();
  document.getElementById('start-screen').classList.add('hidden');
  document.getElementById('hud-root').classList.remove('hidden');
  gameMode = 'playing';

  if (startAction === 'garage') {
    openGarage();
  } else if (startAction === 'sprint') {
    startEventById('sprint_bayview');
  } else if (startAction === 'drift') {
    startEventById('drift_king');
  } else {
    physics.reset(0, 75, Math.PI * 0.5);
    hud.showToast('Bem-vindo a Bayview! Arraste um MP3 na tela ou aperte [M] Corridas / [G] Garagem.', '#00d4ff', 4.2);
  }
}

function openGarage() {
  gameMode = 'garage';
  trafficPolice.stopChase();
  city.garageRing.visible = false;
  city.garagePillar.visible = false;
  document.getElementById('hud-root').classList.add('hidden');
  document.getElementById('events-modal').classList.add('hidden');
  if (playerCarBuilt) playerCarBuilt.root.visible = false;
  garage.open();
}

function closeGarage() {
  garage.close();
  gameMode = 'playing';
  city.garageRing.visible = true;
  city.garagePillar.visible = true;
  document.getElementById('hud-root').classList.remove('hidden');
  if (playerCarBuilt) playerCarBuilt.root.visible = true;
  physics.reset(0, 42, Math.PI);
  hud.showToast(`${currentCarDef.name} pronto para as ruas!`, '#00ff88', 2.4);
}

function toggleEventMenu() {
  const modal = document.getElementById('events-modal');
  modal.classList.toggle('hidden');
  if (!modal.classList.contains('hidden')) renderEventMenu();
}

function renderEventMenu() {
  const list = document.getElementById('events-list');
  list.innerHTML = '';
  for (const ev of EVENT_DEFS) {
    const card = document.createElement('div');
    card.className = 'event-card';
    card.style.borderLeftColor = ev.cssColor;
    card.innerHTML = `
      <div class="ev-card-head">
        <span class="ev-card-title" style="color:${ev.cssColor}">${ev.name}</span>
        <span class="ev-card-reward">Prêmio: R$ ${ev.reward.toLocaleString('pt-BR')}</span>
      </div>
      <div class="ev-card-desc">${ev.desc}</div>
    `;
    const btn = document.createElement('button');
    btn.className = 'btn-neon btn-small';
    btn.textContent = 'INICIAR AGORA';
    btn.onclick = () => {
      document.getElementById('events-modal').classList.add('hidden');
      startEventById(ev.id);
    };
    card.appendChild(btn);
    list.appendChild(card);
  }
}

function startEventById(eventId) {
  trafficPolice.stopChase();
  const def = eventManager.startEvent(eventId, physics, save.selectedCarId);
  if (def) {
    lastCountdownShown = 0;
    hud.showToast(`Evento: ${def.name} — Prepare-se!`, def.cssColor, 2.5);
  }
}

function showEventResultModal(res) {
  const modal = document.getElementById('result-modal');
  const titleEl = document.getElementById('result-title');
  const bodyEl = document.getElementById('result-body');

  save.money += res.reward;
  persistSave(save);

  if (res.eventType === 'drift') {
    titleEl.textContent = res.won ? '🏆 DRIFT KING!' : '🏁 DESAFIO FINALIZADO';
    titleEl.style.color = res.won ? '#00ff88' : '#ffaa00';
    bodyEl.innerHTML = `
      <p><b>${res.eventName}</b></p>
      <p>Pontuação Final: <b>${res.score.toLocaleString('pt-BR')} pts</b> (Meta: ${res.targetScore.toLocaleString('pt-BR')} pts)</p>
      <p class="reward-line">+ R$ ${res.reward.toLocaleString('pt-BR')} adicionados à sua conta!</p>
    `;
  } else {
    titleEl.textContent = res.won ? '🏆 1º LUGAR — VITÓRIA!' : `🏁 VOCÊ TERMINOU EM ${res.position}º LUGAR`;
    titleEl.style.color = res.won ? '#00ff88' : '#00d4ff';
    const mins = Math.floor(res.time / 60);
    const secs = (res.time % 60).toFixed(2).padStart(5, '0');
    bodyEl.innerHTML = `
      <p><b>${res.eventName}</b></p>
      <p>Tempo Total: <b>${mins}:${secs}</b> • Posição: <b>${res.position}º de ${res.totalRacers}</b></p>
      <p class="reward-line">+ R$ ${res.reward.toLocaleString('pt-BR')} adicionados à sua conta!</p>
    `;
  }
  modal.classList.remove('hidden');
}

// --- Ligações de Botões ---
document.getElementById('btn-play-free').onclick = () => enterGameMode('freeroam');
document.getElementById('btn-play-race').onclick = () => enterGameMode('sprint');
document.getElementById('btn-play-drift').onclick = () => enterGameMode('drift');
document.getElementById('btn-play-garage').onclick = () => enterGameMode('garage');

document.getElementById('hud-btn-garage').onclick = () => {
  if (!eventManager.activeEvent) openGarage();
};
document.getElementById('hud-btn-events').onclick = () => toggleEventMenu();
document.getElementById('hud-btn-police').onclick = () => {
  if (!eventManager.activeEvent && !trafficPolice.chaseActive) {
    trafficPolice.triggerChase(1);
    hud.showToast('🚨 PERSEGUIÇÃO POLICIAL ATIVADA!', '#ff2244', 2.8);
  }
};
const btnBloom = document.getElementById('hud-btn-bloom');
if (btnBloom) {
  btnBloom.onclick = () => {
    bloomEnabled = !bloomEnabled;
    btnBloom.textContent = bloomEnabled ? '✨ Ultra' : '⚡ Médio';
    hud.showToast(bloomEnabled ? 'Gráficos ULTRA (Bloom HDR Ativo)' : 'Gráficos MÉDIO (Performance Máxima)', '#00d4ff', 1.8);
  };
}

document.getElementById('btn-close-garage').onclick = () => closeGarage();
document.getElementById('btn-close-events').onclick = () => document.getElementById('events-modal').classList.add('hidden');
document.getElementById('btn-close-result').onclick = () => document.getElementById('result-modal').classList.add('hidden');

// Controles do Rádio
const radioTitleEl = document.getElementById('radio-title');
const radioArtistEl = document.getElementById('radio-artist');
const btnRadioPlay = document.getElementById('radio-play');
const btnRadioMute = document.getElementById('radio-mute');
const mp3Input = document.getElementById('mp3-file-input');

audio.onTrackChange = (track, playing, muted) => {
  if (track) {
    radioTitleEl.textContent = track.title;
    radioArtistEl.textContent = track.artist;
  }
  btnRadioPlay.textContent = playing ? '⏸' : '▶';
  btnRadioMute.textContent = muted ? '🔇' : '🔊';
};
audio.notifyTrackUI();

document.getElementById('radio-prev').onclick = () => { audio.init(); audio.prevTrack(); };
document.getElementById('radio-next').onclick = () => { audio.init(); audio.nextTrack(); };
btnRadioPlay.onclick = () => { audio.init(); audio.toggleMusic(); };
btnRadioMute.onclick = () => { audio.init(); audio.toggleMute(); };
document.getElementById('radio-load-mp3').onclick = () => { audio.init(); mp3Input.click(); };
mp3Input.onchange = e => {
  if (e.target.files && e.target.files.length > 0) {
    audio.addLocalMp3Files(e.target.files);
    hud.showToast(`🎵 ${e.target.files.length} música(s) adicionada(s) ao Rádio!`, '#00ff88', 2.6);
  }
};

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

function renderFrame() {
  if (bloomEnabled) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

// --- Loop Principal ---
let prevTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  const timeSec = now / 1000;

  city.update(timeSec);

  if (gameMode === 'menu') {
    menuOrbitAngle += dt * 0.28;
    const cx = 0;
    const cz = 75;
    playerCarBuilt.root.visible = true;
    playerCarBuilt.root.position.set(cx, 0, cz);
    playerCarBuilt.root.rotation.y = Math.PI * 0.5;
    playerCarBuilt.setNitroActive(false, timeSec, dt);

    moonLight.position.set(cx + 35, 65, cz - 30);
    moonLight.target.position.set(cx, 0, cz);

    camera.position.set(
      cx + Math.sin(menuOrbitAngle) * 5.8,
      1.62 + Math.sin(menuOrbitAngle * 0.7) * 0.25,
      cz + Math.cos(menuOrbitAngle) * 5.8
    );
    camera.lookAt(cx - 0.4, 0.78, cz);
    particles.update(dt, cx, cz, camera);
    renderFrame();
    return;
  }

  if (gameMode === 'garage') {
    garage.update(dt, camera);
    audio.updateCarAudio(dt, timeSec, physics, trafficPolice, true);
    renderFrame();
    return;
  }

  // --- Modo Jogando ---
  const input = readInput();
  const carCfg = save.carConfigs[save.selectedCarId];
  const physRes = physics.update(dt, input, currentCarDef, carCfg.upgrades, city.colliders);

  // Dispara Backfire visual no escapamento ao trocar de marcha em alto RPM!
  if (physics.justShiftedUp) {
    playerCarBuilt.triggerBackfire();
  }

  playerCarBuilt.root.position.set(physics.x, 0, physics.z);
  playerCarBuilt.root.rotation.y = physics.yaw;
  playerCarBuilt.bodyTilt.rotation.x = physics.pitchTilt;
  playerCarBuilt.bodyTilt.rotation.z = physics.rollTilt;
  playerCarBuilt.updateWheels(physics.steer, physics.forwardSpeed, dt);
  playerCarBuilt.setNitroActive(physics.nitroActive, timeSec, dt);
  playerCarBuilt.setBraking(physics.brake > 0 || physics.handbrake);

  // Sombra da luz direcional acompanha o carro do jogador
  moonLight.position.set(physics.x + 35, 65, physics.z - 30);
  moonLight.target.position.set(physics.x, 0, physics.z);

  // Partículas + Marcas de pneu (Skidmarks) + Camera Shake
  if (physics.isDrifting || (physics.handbrake && physics.speedKmh > 28)) {
    particles.emitDriftSmoke(physics.x, physics.z, physics.yaw, 2);
    particles.addSkidmarks(physics.x, physics.z, physics.yaw, dt);
  }
  if (physics.lastImpactStrength > 0.15 && physics.lastImpactPos) {
    particles.emitSparks(physics.lastImpactPos.x, physics.lastImpactPos.z, 18);
    audio.playImpact(physics.lastImpactStrength);
    cameraShake = Math.min(0.65, cameraShake + physics.lastImpactStrength * 0.55);
  }

  if (physRes.bankedDriftPoints > 0) {
    const cash = Math.max(50, Math.round(physRes.bankedDriftPoints * 0.08));
    save.money += cash;
    persistSave(save);
    eventManager.addDriftPoints(physRes.bankedDriftPoints);
    hud.showToast(`🔥 DRIFT! +${physRes.bankedDriftPoints.toLocaleString('pt-BR')} pts (+R$ ${cash})`, '#ffaa00', 2.2);
  }

  // Trânsito e Polícia
  const inEvent = !!eventManager.activeEvent;
  const tpRes = trafficPolice.update(dt, timeSec, physics, city.colliders, {
    trafficEnabled: !inEvent || eventManager.activeEvent.type === 'sprint',
    policeEnabled: !inEvent,
  });

  if (tpRes.nearMiss) {
    physics.addNitro(14);
    save.money += 150;
    persistSave(save);
    hud.showToast('⚡ FINA PERFEITA! +14% NITRO • +R$ 150', '#00ffaa', 1.7);
  }
  if (tpRes.collisionPos) {
    particles.emitSparks(tpRes.collisionPos.x, tpRes.collisionPos.z, 18);
    audio.playImpact(tpRes.collisionStrength);
    cameraShake = Math.min(0.7, cameraShake + tpRes.collisionStrength * 0.5);
  }
  if (tpRes.chaseStarted) {
    hud.showToast('🚨 POLÍCIA NA COLA! FUJA PELAS AVENIDAS!', '#ff2244', 3.0);
  }
  if (tpRes.escaped) {
    save.money += tpRes.escapeReward;
    persistSave(save);
    hud.showToast(`✅ FUGA PERFEITA! +R$ ${tpRes.escapeReward.toLocaleString('pt-BR')}`, '#00ff88', 3.5);
  }
  if (tpRes.busted) {
    const fine = Math.min(save.money, 1200);
    save.money -= fine;
    persistSave(save);
    physics.reset(0, 75, Math.PI * 0.5);
    hud.showToast(`🚔 VOCÊ FOI PRESO! Multa de R$ ${fine.toLocaleString('pt-BR')}`, '#ff2244', 3.6);
  }

  // Eventos
  const evRes = eventManager.update(dt, timeSec, physics);
  if (evRes) {
    if (evRes.type === 'countdown') {
      hud.setCountdown(String(evRes.value));
      if (evRes.value !== lastCountdownShown) {
        lastCountdownShown = evRes.value;
        audio.playBeep(520, 0.16);
      }
    } else if (evRes.type === 'race_go') {
      hud.setCountdown('VAI!');
      audio.playBeep(940, 0.30);
      setTimeout(() => hud.setCountdown(null), 850);
    } else if (evRes.type === 'checkpoint') {
      audio.playBeep(780, 0.10);
    } else if (evRes.type === 'event_finished') {
      hud.setCountdown(null);
      audio.playBeep(1040, 0.35);
      showEventResultModal(evRes);
    }
  } else if (eventManager.state !== 'countdown') {
    const nearbyEv = eventManager.getNearbyTrigger(physics.x, physics.z);
    if (nearbyEv) {
      hud.setPrompt(`Aperte [E] para iniciar: ${nearbyEv.name}`);
    } else if (!inEvent && Math.hypot(physics.x - city.garageSpotPos.x, physics.z - city.garageSpotPos.z) < 11) {
      hud.setPrompt('Aperte [G] ou [E] para entrar na GARAGEM');
    } else {
      hud.setPrompt(null);
    }
  }

  // Câmera Dinâmica com Tremor de Velocidade/Nitro/Impacto
  const fx = -Math.sin(physics.yaw);
  const fz = -Math.cos(physics.yaw);
  const rx = Math.cos(physics.yaw);
  const rz = -Math.sin(physics.yaw);

  cameraShake = Math.max(0, cameraShake - dt * 2.2);
  const speedShake = physics.nitroActive ? 0.08 : (physics.speedKmh > 235 ? 0.035 : 0);
  const totalShake = cameraShake + speedShake;
  const sx = (Math.random() - 0.5) * totalShake;
  const sy = (Math.random() - 0.5) * totalShake;

  let targetCamPos, targetLookAt, targetFov;
  if (cameraMode === 0) {
    // Câmera estilo NFS Underground 2: próxima, baixa e imponente!
    const dist = 5.75 + (physics.speedKmh / 240) * 1.15 + (physics.nitroActive ? 0.95 : 0);
    const height = 2.02 + (physics.speedKmh / 350) * 0.25;
    const driftShift = -physics.lateralSpeed * 0.08;
    targetCamPos = new THREE.Vector3(
      physics.x - fx * dist + rx * driftShift,
      height,
      physics.z - fz * dist + rz * driftShift
    );
    targetLookAt = new THREE.Vector3(physics.x + fx * 6.2, 0.92, physics.z + fz * 6.2);
    targetFov = 58 + (physics.speedKmh / 300) * 12 + (physics.nitroActive ? 10 : 0);
  } else if (cameraMode === 1) {
    const dist = 5.4 + (physics.nitroActive ? 0.7 : 0);
    targetCamPos = new THREE.Vector3(physics.x - fx * dist, 1.55, physics.z - fz * dist);
    targetLookAt = new THREE.Vector3(physics.x + fx * 8.2, 0.90, physics.z + fz * 8.2);
    targetFov = 66 + (physics.nitroActive ? 10 : 0);
  } else {
    targetCamPos = new THREE.Vector3(physics.x + fx * 0.55, 1.44, physics.z + fz * 0.55);
    targetLookAt = new THREE.Vector3(physics.x + fx * 24, 1.10, physics.z + fz * 24);
    targetFov = 72 + (physics.nitroActive ? 8 : 0);
  }

  const camLerp = cameraMode === 2 ? 1.0 : Math.min(1, dt * 8.5);
  cameraPos.lerp(targetCamPos, camLerp);
  cameraLook.lerp(targetLookAt, Math.min(1, dt * 12));
  camera.position.set(cameraPos.x + sx, cameraPos.y + sy, cameraPos.z);
  camera.lookAt(cameraLook);
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 7);
  camera.updateProjectionMatrix();

  particles.update(dt, physics.x, physics.z, camera);
  audio.updateCarAudio(dt, timeSec, physics, trafficPolice, false);
  hud.update(dt, timeSec, {
    physics,
    save,
    carDef: currentCarDef,
    trafficPolice,
    eventManager,
  });

  renderFrame();
}

requestAnimationFrame(animate);
