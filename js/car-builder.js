import * as THREE from '../vendor/three/three.module.min.js';
import { getCarById, getNeonDef } from './cars-data.js';
import { EXTRA_MODELS, instantiateNormalizedCarGLB } from './model-loader.js';

let glowTextureCache = null;
export function getGlowTexture() {
  if (glowTextureCache) return glowTextureCache;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.70)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.18)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTextureCache = new THREE.CanvasTexture(c);
  return glowTextureCache;
}

let contactShadowCache = null;
function getContactShadowTexture() {
  if (contactShadowCache) return contactShadowCache;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.scale(1, 2);
  const g = ctx.createRadialGradient(128, 128, 28, 128, 128, 122);
  g.addColorStop(0.0, 'rgba(0,0,0,0.94)');
  g.addColorStop(0.58, 'rgba(0,0,0,0.72)');
  g.addColorStop(0.84, 'rgba(0,0,0,0.24)');
  g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.restore();
  contactShadowCache = new THREE.CanvasTexture(c);
  return contactShadowCache;
}

let underglowTexCache = null;
function getUnderglowTexture() {
  if (underglowTexCache) return underglowTexCache;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);
  ctx.save();
  ctx.scale(1, 2);
  const g = ctx.createRadialGradient(128, 128, 22, 128, 128, 120);
  g.addColorStop(0.0, 'rgba(255,255,255,0.60)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.82)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.20)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.restore();
  underglowTexCache = new THREE.CanvasTexture(c);
  return underglowTexCache;
}

let headlightBeamTexCache = null;
function getHeadlightBeamTexture() {
  if (headlightBeamTexCache) return headlightBeamTexCache;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0.0, 'rgba(225,245,255,0.62)');
  g.addColorStop(0.45, 'rgba(180,224,255,0.20)');
  g.addColorStop(1.0, 'rgba(150,200,255,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(94, 256);
  ctx.lineTo(162, 256);
  ctx.lineTo(252, 0);
  ctx.lineTo(4, 0);
  ctx.closePath();
  ctx.fill();
  headlightBeamTexCache = new THREE.CanvasTexture(c);
  return headlightBeamTexCache;
}

/**
 * Monta qualquer carro jogável ou rival a partir do modelo .glb real em cache,
 * aplicando pintura customizada (ou preservando a textura original do filme),
 * neon underglow, faróis SpotLight, luzes de freio, chamas de Nitro e Backfire!
 */
export function buildPlayerCarMesh(carId, custom = {}, options = {}) {
  const carDef = getCarById(carId);
  const paintHex = custom.paint || carDef.defaults.paint;
  const neonId = custom.neon ?? carDef.defaults.neon;
  const rimHex = custom.rims || carDef.defaults.rims;
  const livery = custom.livery || carDef.defaults.livery;
  const isPlayer = !!options.isPlayer;

  const { length: L, width: W } = carDef.dimensions;
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);

  const inst = instantiateNormalizedCarGLB(carDef.glbPath, L, carDef.yawOffset, {
    castShadow: isPlayer,
  });

  let actualW = W;
  let actualL = L;
  let wheelNodes = [];
  let brakeMats = [];

  if (inst) {
    actualW = inst.size.x || W;
    actualL = inst.size.z || L;
    wheelNodes = inst.wheelNodes;
    brakeMats = inst.brakeLightMaterials;
    bodyTilt.add(inst.group);

    // Customização de Pintura & Rodas nos materiais reais do .glb
    const isCustomPaint =
      livery === 'custom' ||
      paintHex.toLowerCase() !== carDef.defaults.paint.toLowerCase();

    for (const m of inst.materials) {
      const mName = m.name || '';

      // Pintura da Carroceria
      if (carDef.paintMaterials && carDef.paintMaterials.includes(mName)) {
        if (carDef.id === 'supra_mk4' || carDef.id === 'eclipse_gsx' || isCustomPaint) {
          // Para Skyline/M3 com pintura custom, remove o mapa de decalque se quiser cor lisa metálica
          if (isCustomPaint && livery === 'custom' && m.map) {
            m.map = null;
          }
          m.color.set(paintHex);
          if (m.roughness !== undefined) m.roughness = 0.16;
          if (m.metalness !== undefined) m.metalness = 0.72;
          if (m.clearcoat !== undefined) m.clearcoat = 1.0;
          m.needsUpdate = true;
        }
      }

      // Cor das Rodas
      if (carDef.rimMaterials && carDef.rimMaterials.includes(mName)) {
        if (rimHex.toLowerCase() !== '#dce3ec') {
          m.color.set(rimHex);
          if (m.metalness !== undefined) m.metalness = 0.85;
          if (m.roughness !== undefined) m.roughness = 0.22;
          m.needsUpdate = true;
        }
      }

      // Faróis e Lanternas
      if (carDef.lightMaterials && carDef.lightMaterials.includes(mName)) {
        if (m.emissive) {
          m.emissive.setHex(mName.toLowerCase().includes('red') ? 0xff1122 : 0xdcf4ff);
          m.emissiveIntensity = 1.8;
        }
      }
    }
  } else {
    // Fallback mínimo apenas se algo falhar no load
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(W, 1.0, L),
      new THREE.MeshStandardMaterial({ color: paintHex, metalness: 0.7, roughness: 0.2 })
    );
    box.position.y = 0.6;
    bodyTilt.add(box);
  }

  const halfL = actualL * 0.5;
  const halfW = actualW * 0.5;
  const glowTex = getGlowTexture();

  // --- Faróis Xenon + SpotLight Real ---
  const beamPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(actualW * 2.5, 18),
    new THREE.MeshBasicMaterial({
      map: getHeadlightBeamTexture(),
      color: 0xd0eeff,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  beamPlane.rotation.x = -Math.PI / 2;
  beamPlane.position.set(0, 0.052, -halfL - 9.0);
  root.add(beamPlane);

  for (const sx of [-1, 1]) {
    const hlHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xdaf4ff,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    hlHalo.scale.set(0.68, 0.42, 1);
    hlHalo.position.set(sx * (halfW * 0.66), 0.58, -halfL - 0.04);
    bodyTilt.add(hlHalo);
  }

  if (isPlayer) {
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, 0.4, -28);
    root.add(spotTarget);

    const headSpot = new THREE.SpotLight(0xdaf0ff, 28, 65, Math.PI * 0.24, 0.55, 1.35);
    headSpot.position.set(0, 0.85, -halfL - 0.15);
    headSpot.target = spotTarget;
    root.add(headSpot);
  }

  // --- Halos de Lanterna Traseira (Brilham forte quando freia!) ---
  const tailHalos = [];
  for (const sx of [-1, 1]) {
    const spMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff1525,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(spMat);
    sp.scale.set(1.05, 0.55, 1);
    sp.position.set(sx * (halfW * 0.62), 0.68, halfL + 0.04);
    bodyTilt.add(sp);
    tailHalos.push(spMat);
  }

  // --- Chamas de Nitro NOS + Backfire no escapamento ---
  const nitroFlames = [];
  const backfireFlames = [];
  const exhaustXs = carDef.bodyType === 'charger' || carDef.bodyType === 'm3_gtr'
    ? [-0.46, 0.46]
    : [0.44];

  for (const ex of exhaustXs) {
    const flameGroup = new THREE.Group();
    const outerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 1.60, 10),
      new THREE.MeshBasicMaterial({
        color: 0x00b8ff, transparent: true, opacity: 0.90,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    outerCone.rotation.x = Math.PI / 2;
    outerCone.position.z = 0.80;
    flameGroup.add(outerCone);

    const innerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.95, 8),
      new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.98,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    innerCone.rotation.x = Math.PI / 2;
    innerCone.position.z = 0.48;
    flameGroup.add(innerCone);

    flameGroup.position.set(ex, 0.25, halfL + 0.02);
    flameGroup.visible = false;
    bodyTilt.add(flameGroup);
    nitroFlames.push(flameGroup);

    const bf = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.80, 8),
      new THREE.MeshBasicMaterial({
        color: 0xff7711, transparent: true, opacity: 0.95,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    bf.rotation.x = Math.PI / 2;
    bf.position.set(ex, 0.25, halfL + 0.42);
    bf.visible = false;
    bodyTilt.add(bf);
    backfireFlames.push(bf);
  }

  // --- Sombra de Contato + Neon Underglow (NFS Underground 2) ---
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(actualW * 1.40, actualL * 1.18),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(), transparent: true, opacity: 0.88, depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.032;
  root.add(shadowPlane);

  const neonDef = getNeonDef(neonId);
  const neonEnabled = neonDef.id !== 'off';

  const underglowMat = new THREE.MeshBasicMaterial({
    map: getUnderglowTexture(),
    color: neonDef.hex,
    transparent: true,
    opacity: neonEnabled ? 0.88 : 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const underglowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(actualW * 2.15, actualL * 1.45),
    underglowMat
  );
  underglowPlane.rotation.x = -Math.PI / 2;
  underglowPlane.position.y = 0.045;
  root.add(underglowPlane);

  const neonLight = new THREE.PointLight(neonDef.hex, neonEnabled ? 4.4 : 0, 11, 1.6);
  neonLight.position.set(0, 0.42, 0);
  root.add(neonLight);

  let backfireTimer = 0;

  return {
    root,
    bodyTilt,
    carDef,
    triggerBackfire() {
      backfireTimer = 0.16;
    },
    setNitroActive(active, time, dt = 0.016) {
      for (const f of nitroFlames) {
        f.visible = active;
        if (active) {
          const pulse = 0.85 + Math.sin(time * 62) * 0.28 + Math.random() * 0.18;
          f.scale.set(1, 1, pulse);
        }
      }
      if (backfireTimer > 0) {
        backfireTimer -= dt;
        for (const bf of backfireFlames) {
          bf.visible = !active && backfireTimer > 0;
          bf.scale.set(1, 1, 0.7 + Math.random() * 0.6);
        }
      } else {
        for (const bf of backfireFlames) bf.visible = false;
      }
    },
    setBraking(braking) {
      const op = braking ? 0.92 : 0.45;
      for (const h of tailHalos) h.opacity = op;
      const ei = braking ? 4.2 : 1.6;
      for (const m of brakeMats) m.emissiveIntensity = ei;
    },
    updateWheels(steerAngle, speedMs, dt) {
      const dRot = (speedMs / 0.34) * dt;
      for (const w of wheelNodes) {
        w.rotation.x -= dRot;
      }
    },
  };
}

/**
 * Viatura Policial Nissan GT-R 2013 (.glb real) com giroflex animado vermelho e azul!
 */
export function buildPoliceCarMesh() {
  const root = new THREE.Group();
  const inst = instantiateNormalizedCarGLB(EXTRA_MODELS.police, 4.72, Math.PI, {
    fixPoliceTires: true,
  });

  if (inst) {
    root.add(inst.group);
  }

  const L = inst ? inst.size.z : 4.72;
  const W = inst ? inst.size.x : 1.92;

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.4, L * 1.18),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.85, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.032;
  root.add(shadow);

  // Barra de giroflex luminosa sobre o teto do GT-R Police
  const glowTex = getGlowTexture();
  const barY = 1.46;
  const redHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xff1122, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  redHalo.scale.set(2.5, 2.5, 1);
  redHalo.position.set(-0.34, barY, 0.15);
  root.add(redHalo);

  const blueHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x0088ff, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  blueHalo.scale.set(2.5, 2.5, 1);
  blueHalo.position.set(0.34, barY, 0.15);
  root.add(blueHalo);

  return {
    root,
    wheels: [],
    updateSiren(time) {
      const phase = Math.floor(time * 9.5) % 2 === 0;
      redHalo.visible = phase;
      blueHalo.visible = !phase;
    },
  };
}

/**
 * Carros de trânsito NPC (.glb reais: Ford Mondeo Taxi & Chevy Malibu Taxi)
 */
export function buildTrafficCarMesh(variant = 0) {
  const root = new THREE.Group();
  const url = variant % 2 === 0 ? EXTRA_MODELS.traffic_taxi : EXTRA_MODELS.traffic_malibu;
  const inst = instantiateNormalizedCarGLB(url, 4.55, Math.PI);

  if (inst) {
    root.add(inst.group);
  }

  const L = inst ? inst.size.z : 4.55;
  const W = inst ? inst.size.x : 1.86;

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.4, L * 1.18),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.80, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.032;
  root.add(shadow);

  return { root, length: L, width: W };
}
