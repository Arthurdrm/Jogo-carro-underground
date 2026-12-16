import * as THREE from '../vendor/three/three.module.min.js';
import { getCarById, getNeonDef } from './cars-data.js';

// Cache de texturas radiais para neon, halos e sombra de contato
let glowTextureCache = null;
export function getGlowTexture() {
  if (glowTextureCache) return glowTextureCache;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.20)');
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
  const g = ctx.createRadialGradient(128, 256, 30, 128, 256, 235);
  g.addColorStop(0.0, 'rgba(0,0,0,0.88)');
  g.addColorStop(0.58, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.84, 'rgba(0,0,0,0.22)');
  g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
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
  // Gradiente elíptico que chega a 0% antes de tocar as bordas (zero recorte retangular!)
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
  g.addColorStop(0.0, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.82)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.22)');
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
  g.addColorStop(0.0, 'rgba(220,242,255,0.62)');
  g.addColorStop(0.45, 'rgba(180,224,255,0.22)');
  g.addColorStop(1.0, 'rgba(150,200,255,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(92, 256);
  ctx.lineTo(164, 256);
  ctx.lineTo(252, 0);
  ctx.lineTo(4, 0);
  ctx.closePath();
  ctx.fill();
  headlightBeamTexCache = new THREE.CanvasTexture(c);
  return headlightBeamTexCache;
}

// Textura lateral transparente de vinis/decalques (aplicada sobre a carroceria esculpida!)
function createSideDecalTexture(carDef, liveryStyle) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 160);

  if (liveryStyle === 'clean') {
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  if (liveryStyle === 'signature') {
    if (carDef.bodyType === 'skyline') {
      // Livery icônico do Skyline GT-R R34 do Brian (2 Fast 2 Furious)
      ctx.fillStyle = '#0050ff';
      ctx.fillRect(10, 108, 492, 18);
      ctx.beginPath();
      ctx.moveTo(12, 92);
      ctx.lineTo(175, 92);
      ctx.lineTo(205, 58);
      ctx.lineTo(498, 58);
      ctx.lineTo(498, 82);
      ctx.lineTo(216, 82);
      ctx.lineTo(186, 104);
      ctx.lineTo(12, 104);
      ctx.closePath();
      ctx.fill();

      // Frisos ciano brilhantes
      ctx.fillStyle = '#00d8ff';
      ctx.fillRect(12, 128, 488, 5);
      ctx.fillRect(205, 51, 293, 5);

      // Recortes geométricos característicos atrás do para-lama dianteiro
      ctx.fillStyle = '#0040dd';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(108 + i * 16, 62 + (i % 2) * 8, 10, 20);
      }

      // Badge GT-R
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('GT-R  R34', 385, 42);
    } else if (carDef.bodyType === 'supra') {
      ctx.fillStyle = '#20ee55';
      ctx.beginPath();
      ctx.moveTo(85, 124);
      ctx.lineTo(215, 42);
      ctx.lineTo(315, 58);
      ctx.lineTo(245, 96);
      ctx.lineTo(420, 38);
      ctx.lineTo(465, 86);
      ctx.lineTo(330, 130);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.stroke();
    } else if (carDef.bodyType === 'eclipse') {
      ctx.fillStyle = '#0066ff';
      ctx.beginPath();
      ctx.moveTo(35, 142);
      ctx.lineTo(190, 34);
      ctx.lineTo(295, 34);
      ctx.lineTo(150, 142);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e0ecfa';
      ctx.beginPath();
      ctx.moveTo(190, 142);
      ctx.lineTo(330, 42);
      ctx.lineTo(380, 42);
      ctx.lineTo(245, 142);
      ctx.closePath();
      ctx.fill();
    } else if (carDef.bodyType === 'rx7') {
      ctx.fillStyle = '#14171f';
      ctx.beginPath();
      ctx.moveTo(55, 132);
      ctx.lineTo(255, 48);
      ctx.lineTo(465, 72);
      ctx.lineTo(435, 118);
      ctx.lineTo(250, 96);
      ctx.lineTo(95, 144);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#dce6f4';
      ctx.lineWidth = 5;
      ctx.stroke();
    } else if (carDef.bodyType === 's2000') {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(75 + i * 95, 134);
        ctx.lineTo(135 + i * 95, 40);
        ctx.lineTo(165 + i * 95, 40);
        ctx.lineTo(110 + i * 95, 134);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#ff0077';
      ctx.fillRect(16, 116, 480, 10);
    } else {
      ctx.fillStyle = '#d4dce8';
      ctx.fillRect(390, 38, 16, 94);
      ctx.fillRect(412, 38, 7, 94);
    }
  } else if (liveryStyle === 'racing') {
    ctx.fillStyle = carDef.defaults.accent || '#00aaff';
    ctx.fillRect(0, 88, 512, 15);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 108, 512, 6);
  } else if (liveryStyle === 'tribal') {
    ctx.fillStyle = '#0e121a';
    ctx.beginPath();
    ctx.moveTo(28, 118);
    ctx.lineTo(170, 48);
    ctx.lineTo(240, 82);
    ctx.lineTo(362, 40);
    ctx.lineTo(484, 96);
    ctx.lineTo(340, 120);
    ctx.lineTo(220, 98);
    ctx.lineTo(92, 138);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = carDef.defaults.accent || '#00e6ff';
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Textura de textura de fibra de carbono para aerofólio, difusor e splitter
let carbonTexCache = null;
function getCarbonTexture() {
  if (carbonTexCache) return carbonTexCache;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#12151c';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1c212c' : '#0f1218';
      ctx.fillRect(x, y, 4, 4);
      ctx.fillRect(x + 4, y + 4, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  carbonTexCache = tex;
  return tex;
}

// Constrói geometria esculpida do corpo principal do carro com perfil lateral aerodinâmico real
function createSculptedChassisGeometry(bodyType, L, W) {
  const halfL = L * 0.5;
  const s = new THREE.Shape();

  if (bodyType === 'charger') {
    // Perfil muscle car 1970 longo e reto com traseira fastback
    s.moveTo(-halfL, 0.30);
    s.lineTo(-halfL + 0.08, 0.78);
    s.lineTo(-halfL * 0.12, 0.84);  // Capô longo
    s.lineTo(halfL * 0.04, 0.88);
    s.lineTo(halfL * 0.96, 0.84);   // Linha de cintura reta
    s.lineTo(halfL, 0.72);
    s.lineTo(halfL - 0.06, 0.32);
    s.closePath();
  } else if (bodyType === 'supra' || bodyType === 'rx7') {
    // Perfil esportivo curvilíneo e baixo
    s.moveTo(-halfL, 0.27);
    s.quadraticCurveTo(-halfL + 0.06, 0.62, -halfL + 0.38, 0.72);
    s.lineTo(-halfL * 0.16, 0.82);
    s.quadraticCurveTo(halfL * 0.35, 0.88, halfL - 0.14, 0.84);
    s.quadraticCurveTo(halfL + 0.02, 0.72, halfL - 0.06, 0.30);
    s.closePath();
  } else if (bodyType === 's2000') {
    // Roadster esportivo baixo e compacto
    s.moveTo(-halfL, 0.26);
    s.quadraticCurveTo(-halfL + 0.05, 0.58, -halfL + 0.36, 0.69);
    s.lineTo(-halfL * 0.08, 0.77);
    s.lineTo(halfL - 0.10, 0.79);
    s.lineTo(halfL, 0.66);
    s.lineTo(halfL - 0.05, 0.28);
    s.closePath();
  } else {
    // Nissan Skyline GT-R R34 & Eclipse: frente baixa agressiva, linha de cintura marcada e traseira firme!
    s.moveTo(-halfL, 0.27);
    s.lineTo(-halfL + 0.05, 0.60);
    s.quadraticCurveTo(-halfL + 0.14, 0.74, -halfL + 0.44, 0.77);
    s.lineTo(-halfL * 0.16, 0.86);  // Base do para-brisa
    s.lineTo(halfL * 0.56, 0.88);   // Linha do ombro traseiro R34
    s.lineTo(halfL - 0.06, 0.87);   // Porta-malas reto do R34
    s.lineTo(halfL, 0.72);
    s.lineTo(halfL - 0.04, 0.30);
    s.closePath();
  }

  const innerW = W - 0.22;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: innerW,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.09,
    bevelThickness: 0.11,
  });
  geo.translate(0, 0, -innerW * 0.5);
  // Mapeia +X do Shape para +Z do carro (-L/2 = frente em -Z, +L/2 = traseira em +Z)
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Constrói a estufa (cabine/teto + vidros inclinados reais) com ExtrudeGeometry chanfrado!
function createSculptedCabinGeometry(bodyType, L, W) {
  const halfL = L * 0.5;
  const s = new THREE.Shape();

  if (bodyType === 'charger') {
    s.moveTo(-halfL * 0.16, 0.80);
    s.lineTo(halfL * 0.08, 1.32);
    s.lineTo(halfL * 0.52, 1.31);
    s.lineTo(halfL * 0.88, 0.82);
    s.closePath();
  } else if (bodyType === 'supra' || bodyType === 'rx7') {
    s.moveTo(-halfL * 0.22, 0.78);
    s.quadraticCurveTo(-halfL * 0.02, 1.24, halfL * 0.16, 1.26);
    s.lineTo(halfL * 0.42, 1.24);
    s.quadraticCurveTo(halfL * 0.74, 1.06, halfL * 0.86, 0.82);
    s.closePath();
  } else {
    // Skyline GT-R R34 (teto esportivo cupê bem proporcional com coluna C marcante!)
    s.moveTo(-halfL * 0.20, 0.82);
    s.lineTo(halfL * 0.05, 1.32);
    s.lineTo(halfL * 0.48, 1.31);
    s.lineTo(halfL * 0.74, 0.85);
    s.closePath();
  }

  const cabW = W * 0.72;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: cabW,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.05,
    bevelThickness: 0.08,
  });
  geo.translate(0, 0, -cabW * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Roda JDM esportiva côncava detalhada (6 raios + disco metálico + pinça Brembo vermelha)
function createRealisticWheel(rimColorHex, radius = 0.365, width = 0.30) {
  const wheelGroup = new THREE.Group();

  // Pneu perfil baixo com parede lateral esculpida
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x13151a,
    roughness: 0.82,
    metalness: 0.08,
  });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  wheelGroup.add(tire);

  // Anel externo (lip) do aro cromado/polido
  const lipGeo = new THREE.TorusGeometry(radius * 0.70, 0.026, 10, 24);
  lipGeo.rotateY(Math.PI / 2);
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: rimColorHex,
    roughness: 0.16,
    metalness: 0.92,
    clearcoat: 0.8,
  });
  for (const sx of [-width * 0.46, width * 0.46]) {
    const lip = new THREE.Mesh(lipGeo, rimMat);
    lip.position.x = sx;
    wheelGroup.add(lip);
  }

  // Tambor interno escuro do aro
  const barrelGeo = new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width * 0.92, 20);
  barrelGeo.rotateZ(Math.PI / 2);
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x0e1015, roughness: 0.4, metalness: 0.7 });
  wheelGroup.add(new THREE.Mesh(barrelGeo, barrelMat));

  // Disco de freio de aço ventilado
  const discGeo = new THREE.CylinderGeometry(radius * 0.54, radius * 0.54, 0.04, 18);
  discGeo.rotateZ(Math.PI / 2);
  const discMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.35, metalness: 0.9 });
  wheelGroup.add(new THREE.Mesh(discGeo, discMat));

  // 6 raios JDM (estilo Volk TE37 / Skyline R34!)
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.01, radius * 1.28, 0.048),
      rimMat
    );
    spoke.rotation.x = (i * Math.PI) / 6;
    wheelGroup.add(spoke);
  }

  // Calota central esportiva
  const capGeo = new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, width + 0.025, 12);
  capGeo.rotateZ(Math.PI / 2);
  const capMat = new THREE.MeshStandardMaterial({ color: 0xcc1122, roughness: 0.25, metalness: 0.7 });
  wheelGroup.add(new THREE.Mesh(capGeo, capMat));

  return wheelGroup;
}

/**
 * Constrói um carro 3D esculpido realista com clearcoat PBR, widebody,
 * faróis Xenon + SpotLight, 4 lanternas LED do Skyline R34, neon underglow,
 * chamas de Nitro e Backfire de troca de marcha!
 */
export function buildPlayerCarMesh(carId, custom = {}, options = {}) {
  const carDef = getCarById(carId);
  const paintHex = custom.paint || carDef.defaults.paint;
  const neonId = custom.neon ?? carDef.defaults.neon;
  const rimHex = custom.rims || carDef.defaults.rims;
  const livery = custom.livery || carDef.defaults.livery;
  const spoiler = custom.spoiler || carDef.defaults.spoiler;
  const isPlayer = !!options.isPlayer;

  const { length: L, width: W, height: H } = carDef.dimensions;
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);

  // Materiais PBR automotivos de alto realismo (refletem o Environment Map noturno!)
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    roughness: 0.16,
    metalness: 0.78,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x050a14,
    roughness: 0.05,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
  });

  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: getCarbonTexture(),
    color: 0x222630,
    roughness: 0.28,
    metalness: 0.45,
    clearcoat: 0.7,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf2fc,
    roughness: 0.08,
    metalness: 0.98,
    clearcoat: 0.5,
  });

  const blackTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0c0e13,
    roughness: 0.65,
    metalness: 0.25,
  });

  // 1. Carroceria principal esculpida (bordas suaves automotivas!)
  const chassisGeo = createSculptedChassisGeometry(carDef.bodyType, L, W);
  const chassisMesh = new THREE.Mesh(chassisGeo, paintMat);
  chassisMesh.castShadow = isPlayer;
  chassisMesh.receiveShadow = true;
  bodyTilt.add(chassisMesh);

  // Painéis de vinil/decalque laterais (ex: faixas azuis do Brian no R34!)
  const sideDecalTex = createSideDecalTexture(carDef, livery);
  const sideDecalMat = new THREE.MeshPhysicalMaterial({
    map: sideDecalTex,
    transparent: true,
    roughness: 0.2,
    metalness: 0.45,
    clearcoat: 0.9,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  for (const sx of [-1, 1]) {
    const decalPlane = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.86, 0.54), sideDecalMat);
    decalPlane.position.set(sx * (W * 0.5 + 0.006), 0.55, 0.04);
    decalPlane.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    bodyTilt.add(decalPlane);
  }

  // Faixas duplas azuis no capô, teto e porta-malas do Skyline R34 (ou estilo Racing)
  if ((livery === 'signature' && carDef.bodyType === 'skyline') || livery === 'racing') {
    const stripeColor = carDef.bodyType === 'skyline' ? 0x0055ff : (carDef.defaults.accent || 0x00aaff);
    const stripeMat = new THREE.MeshPhysicalMaterial({
      color: stripeColor,
      roughness: 0.16,
      metalness: 0.6,
      clearcoat: 1.0,
    });
    for (const sx of [-0.18, 0.18]) {
      // Faixa no capô colada perfeitamente na inclinação do capô
      const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.015, L * 0.30), stripeMat);
      hoodStripe.position.set(sx, 0.835, -L * 0.27);
      hoodStripe.rotation.x = 0.065;
      bodyTilt.add(hoodStripe);

      // Faixa no teto (se não for conversível)
      if (carDef.bodyType !== 's2000') {
        const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.015, L * 0.22), stripeMat);
        roofStripe.position.set(sx, 1.378, L * 0.13);
        bodyTilt.add(roofStripe);
      }

      // Faixa no porta-malas
      const trunkStripe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.015, L * 0.12), stripeMat);
      trunkStripe.position.set(sx, 0.905, L * 0.42);
      bodyTilt.add(trunkStripe);
    }
  }

  // 2. Cabine esculpida (vidros refletivos + teto pintado)
  if (carDef.bodyType === 's2000') {
    const ws = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, 0.46, 0.06), glassMat);
    ws.position.set(0, 1.02, -0.36);
    ws.rotation.x = 0.58;
    bodyTilt.add(ws);

    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(W * 0.74, 0.16, L * 0.34), blackTrimMat);
    cockpit.position.set(0, 0.84, 0.32);
    bodyTilt.add(cockpit);

    for (const sx of [-0.34, 0.34]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 16, Math.PI), chromeMat);
      hoop.position.set(sx, 0.96, 0.72);
      bodyTilt.add(hoop);
    }
  } else {
    const cabinGeo = createSculptedCabinGeometry(carDef.bodyType, L, W);
    const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
    cabinMesh.castShadow = isPlayer;
    bodyTilt.add(cabinMesh);

    // Painel pintado do teto sobre a cabine
    const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(W * 0.68, 0.055, L * 0.24), paintMat);
    roofPlate.position.set(0, 1.345, L * 0.13);
    bodyTilt.add(roofPlate);

    if (carDef.bodyType === 'eclipse') {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.44), carbonMat);
      scoop.position.set(0, 1.40, L * 0.06);
      bodyTilt.add(scoop);
    }
  }

  // 3. Para-lamas alargados (Widebody) e caixas de roda recortadas
  const frontWheelZ = -L * 0.31;
  const rearWheelZ = L * 0.31;
  const wheelX = W * 0.49;

  for (const wz of [frontWheelZ, rearWheelZ]) {
    for (const sx of [-1, 1]) {
      // Arco de para-lama alargado esculpido
      const flare = new THREE.Mesh(
        new THREE.TorusGeometry(0.43, 0.065, 10, 18, Math.PI),
        paintMat
      );
      flare.rotation.y = Math.PI / 2;
      flare.position.set(sx * (W * 0.49), 0.37, wz);
      bodyTilt.add(flare);

      // Cavidade interna escura da caixa de roda
      const well = new THREE.Mesh(
        new THREE.CylinderGeometry(0.41, 0.41, 0.28, 14, 1, false, 0, Math.PI),
        blackTrimMat
      );
      well.rotation.z = Math.PI / 2;
      well.rotation.x = Math.PI / 2;
      well.position.set(sx * (W * 0.42), 0.37, wz);
      bodyTilt.add(well);
    }
  }

  // 4. Kit Aerodinâmico: Splitter dianteiro de carbono, saias laterais, intercooler, emblema GT-R e difusor traseiro
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.07, 0.42), carbonMat);
  splitter.position.set(0, 0.24, -L * 0.5 - 0.06);
  bodyTilt.add(splitter);

  const sideSkirts = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.10, L * 0.56), carbonMat);
  sideSkirts.position.set(0, 0.25, 0.0);
  bodyTilt.add(sideSkirts);

  // Abertura do para-choque dianteiro + Intercooler de alumínio com grade
  const frontOpening = new THREE.Mesh(new THREE.BoxGeometry(W * 0.58, 0.24, 0.08), blackTrimMat);
  frontOpening.position.set(0, 0.38, -L * 0.5 - 0.08);
  bodyTilt.add(frontOpening);

  const intercooler = new THREE.Mesh(new THREE.BoxGeometry(W * 0.52, 0.20, 0.06), chromeMat);
  intercooler.position.set(0, 0.38, -L * 0.5 - 0.09);
  bodyTilt.add(intercooler);

  // Grade superior + Emblema vermelho GT-R no Skyline R34!
  const upperGrille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.44, 0.11, 0.06), blackTrimMat);
  upperGrille.position.set(0, 0.60, -L * 0.5 - 0.08);
  bodyTilt.add(upperGrille);

  if (carDef.bodyType === 'skyline') {
    const gtrBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.07, 0.03),
      new THREE.MeshBasicMaterial({ color: 0xff1e2d })
    );
    gtrBadge.position.set(0.16, 0.60, -L * 0.5 - 0.11);
    bodyTilt.add(gtrBadge);
  }

  // Supercharger (Blower) cromado saindo do capô do Dodge Charger R/T!
  if (carDef.bodyType === 'charger') {
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.76), chromeMat);
    blower.position.set(0, 1.02, -L * 0.22);
    bodyTilt.add(blower);
    const intake = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.15, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xd91122, roughness: 0.25, metalness: 0.5 })
    );
    intake.position.set(0, 1.24, -L * 0.27);
    bodyTilt.add(intake);
  }

  // Difusor traseiro esportivo com 4 aletas verticais
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 0.18, 0.22), carbonMat);
  diffuser.position.set(0, 0.28, L * 0.5 + 0.02);
  bodyTilt.add(diffuser);
  for (const fx of [-0.45, -0.15, 0.15, 0.45]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.24), carbonMat);
    fin.position.set(fx, 0.26, L * 0.5 + 0.05);
    bodyTilt.add(fin);
  }

  // Retrovisores aerodinâmicos
  for (const sx of [-1, 1]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.14), paintMat);
    mirror.position.set(sx * (W * 0.48 + 0.06), 0.94, -L * 0.08);
    bodyTilt.add(mirror);
  }

  // 5. Aerofólio (Carbono real!)
  if (spoiler !== 'none') {
    const spGroup = new THREE.Group();
    const rearZ = L * 0.5 - 0.18;
    const deckY = 0.90;
    if (spoiler === 'gt') {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 1.04, 0.055, 0.32), carbonMat);
      wing.position.set(0, deckY + 0.40, rearZ);
      wing.rotation.x = 0.10;
      spGroup.add(wing);

      for (const sx of [-0.50, 0.50]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.40, 0.18), carbonMat);
        strut.position.set(sx, deckY + 0.20, rearZ);
        spGroup.add(strut);
      }
      for (const sx of [-W * 0.52, W * 0.52]) {
        const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.24, 0.38), paintMat);
        endplate.position.set(sx, deckY + 0.40, rearZ);
        spGroup.add(endplate);
      }
    } else if (spoiler === 'double') {
      for (const dy of [0.22, 0.42]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 1.0, 0.045, 0.26), carbonMat);
        wing.position.set(0, deckY + dy, rearZ);
        spGroup.add(wing);
      }
      for (const sx of [-0.56, 0.56]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.18), carbonMat);
        strut.position.set(sx, deckY + 0.22, rearZ);
        spGroup.add(strut);
      }
    } else if (spoiler === 'lip') {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.07, 0.22), carbonMat);
      lip.position.set(0, deckY + 0.06, rearZ + 0.08);
      lip.rotation.x = 0.24;
      spGroup.add(lip);
    }
    bodyTilt.add(spGroup);
  }

  // 6. Faróis Dianteiros Xenon (HDR emissivo para UnrealBloomPass!) + SpotLight real para o jogador
  const headlightEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdcf4ff,
    emissiveIntensity: 3.4,
    roughness: 0.1,
  });
  const glowTex = getGlowTexture();

  for (const sx of [-1, 1]) {
    // Carcaça máscara negra
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.08), blackTrimMat);
    housing.position.set(sx * (W * 0.32), 0.62, -L * 0.5 - 0.08);
    bodyTilt.add(housing);

    // Lente LED/Xenon brilhante
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.05), headlightEmissiveMat);
    lens.position.set(sx * (W * 0.32), 0.62, -L * 0.5 - 0.11);
    bodyTilt.add(lens);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xc8eeff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo.scale.set(0.9, 0.55, 1);
    halo.position.set(sx * (W * 0.32), 0.62, -L * 0.5 - 0.16);
    bodyTilt.add(halo);
  }

  // Feixe suave no asfalto + SpotLight físico real no carro do jogador!
  const beamPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 2.6, 17),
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
  beamPlane.position.set(0, 0.055, -L * 0.5 - 8.5);
  root.add(beamPlane);

  if (isPlayer) {
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, 0.4, -26);
    root.add(spotTarget);

    const headSpot = new THREE.SpotLight(0xdaf0ff, 26, 62, Math.PI * 0.24, 0.55, 1.35);
    headSpot.position.set(0, 0.85, -L * 0.5 - 0.2);
    headSpot.target = spotTarget;
    root.add(headSpot);
  }

  // 7. Lanternas Traseiras (As 4 icônicas lanternas redondas LED do Skyline R34 com Bloom HDR!)
  const brakeLightMats = [];
  const rearPanelZ = L * 0.5 + 0.085;
  const tailY = 0.67;

  // Painel traseiro escuro ao redor das lanternas
  const rearFascia = new THREE.Mesh(new THREE.BoxGeometry(W * 0.90, 0.26, 0.04), blackTrimMat);
  rearFascia.position.set(0, tailY, rearPanelZ - 0.015);
  bodyTilt.add(rearFascia);

  if (carDef.bodyType === 'skyline') {
    const circles = [
      { x: -W * 0.34, r: 0.115 },
      { x: -W * 0.19, r: 0.092 },
      { x:  W * 0.19, r: 0.092 },
      { x:  W * 0.34, r: 0.115 },
    ];
    for (const ci of circles) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xff1122,
        emissive: 0xff1122,
        emissiveIntensity: 3.2,
        roughness: 0.15,
      });
      brakeLightMats.push(mat);

      // Anel LED externo + núcleo luminoso
      const ring = new THREE.Mesh(new THREE.TorusGeometry(ci.r * 0.82, 0.028, 8, 20), mat);
      ring.position.set(ci.x, tailY, rearPanelZ + 0.015);
      bodyTilt.add(ring);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(ci.r * 0.55, ci.r * 0.55, 0.02, 14), mat);
      core.rotation.x = Math.PI / 2;
      core.position.set(ci.x, tailY, rearPanelZ + 0.008);
      bodyTilt.add(core);
    }
  } else {
    for (const sx of [-1, 1]) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xff1122,
        emissive: 0xff1122,
        emissiveIntensity: 3.2,
        roughness: 0.15,
      });
      brakeLightMats.push(mat);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.11, 0.04), mat);
      tl.position.set(sx * (W * 0.30), tailY, rearPanelZ + 0.01);
      bodyTilt.add(tl);
    }
  }

  // Placa traseira iluminada
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.13, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xe6f2ff, emissive: 0x99ccff, emissiveIntensity: 0.7 })
  );
  plate.position.set(0, 0.45, rearPanelZ + 0.01);
  bodyTilt.add(plate);

  // 8. Escapamentos de titânio + Chamas de Nitro + Backfire (estouro na troca de marcha!)
  const nitroFlames = [];
  const backfireFlames = [];
  const exhaustPositions = carDef.bodyType === 'charger' || carDef.bodyType === 's2000'
    ? [-0.52, 0.52]
    : [0.46, 0.64];

  for (const ex of exhaustPositions) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.26, 12), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.26, L * 0.5 + 0.12);
    bodyTilt.add(pipe);

    // Chama longa azul elétrica do Nitro NOS
    const flameGroup = new THREE.Group();
    const outerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.15, 1.55, 10),
      new THREE.MeshBasicMaterial({
        color: 0x00b8ff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    outerCone.rotation.x = Math.PI / 2;
    outerCone.position.z = 0.78;
    flameGroup.add(outerCone);

    const innerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.95, 8),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    innerCone.rotation.x = Math.PI / 2;
    innerCone.position.z = 0.48;
    flameGroup.add(innerCone);

    flameGroup.position.set(ex, 0.26, L * 0.5 + 0.22);
    flameGroup.visible = false;
    bodyTilt.add(flameGroup);
    nitroFlames.push(flameGroup);

    // Backfire (estouro laranja/amarelo breve ao trocar marcha em alto giro!)
    const bf = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.85, 8),
      new THREE.MeshBasicMaterial({
        color: 0xff7711,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    bf.rotation.x = Math.PI / 2;
    bf.position.set(ex, 0.26, L * 0.5 + 0.62);
    bf.visible = false;
    bodyTilt.add(bf);
    backfireFlames.push(bf);
  }

  // 9. Sombra de contato (ancora o carro no chão) + Neon Underglow (NFS Underground 2!)
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.48, L * 1.24),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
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
    opacity: neonEnabled ? 0.92 : 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const underglowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 2.35, L * 1.56),
    underglowMat
  );
  underglowPlane.rotation.x = -Math.PI / 2;
  underglowPlane.position.y = 0.045;
  root.add(underglowPlane);

  // Tubos de neon emissivos sob as saias laterais (disparam Bloom lindo!)
  const neonTubeMat = new THREE.MeshStandardMaterial({
    color: neonDef.hex,
    emissive: neonDef.hex,
    emissiveIntensity: 3.0,
  });
  for (const sx of [-1, 1]) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, L * 0.62), neonTubeMat);
    tube.position.set(sx * (W * 0.49), 0.19, 0.0);
    tube.visible = neonEnabled;
    bodyTilt.add(tube);
  }

  const neonLight = new THREE.PointLight(neonDef.hex, neonEnabled ? 4.5 : 0, 11, 1.6);
  neonLight.position.set(0, 0.42, 0);
  root.add(neonLight);

  // 10. 4 Rodas JDM realistas (2 dianteiras esterçantes + 2 traseiras)
  const wheelY = 0.365;
  const frontPivots = [];
  const spinMeshes = [];

  for (const [x, z, isFront] of [
    [-wheelX, frontWheelZ, true],
    [ wheelX, frontWheelZ, true],
    [-wheelX, rearWheelZ,  false],
    [ wheelX, rearWheelZ,  false],
  ]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, wheelY, z);
    const wMesh = createRealisticWheel(rimHex, 0.365, 0.30);
    pivot.add(wMesh);
    root.add(pivot);
    spinMeshes.push(wMesh);
    if (isFront) frontPivots.push(pivot);
  }

  let backfireTimer = 0;

  return {
    root,
    bodyTilt,
    frontPivots,
    spinMeshes,
    nitroFlames,
    brakeLightMats,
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
      const intensity = braking ? 6.5 : 2.6;
      for (const m of brakeLightMats) {
        m.emissiveIntensity = intensity;
      }
    },
    updateWheels(steerAngle, speedMs, dt) {
      for (const p of frontPivots) p.rotation.y = steerAngle * 0.52;
      const dRot = (speedMs / 0.365) * dt;
      for (const w of spinMeshes) w.rotation.x -= dRot;
    },
  };
}

/**
 * Viatura Policial realista esculpida com giroflex HDR (brilha forte no Bloom!)
 */
export function buildPoliceCarMesh() {
  const root = new THREE.Group();
  const L = 4.80, W = 1.92;

  const blackMat = new THREE.MeshPhysicalMaterial({ color: 0x0c1018, roughness: 0.22, metalness: 0.65, clearcoat: 0.9 });
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xeef3fa, roughness: 0.22, metalness: 0.3, clearcoat: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x060b16, roughness: 0.06, metalness: 0.2, clearcoat: 1.0 });

  const bodyGeo = createSculptedChassisGeometry('skyline', L, W);
  root.add(new THREE.Mesh(bodyGeo, blackMat));

  const whiteDoors = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, 0.52, L * 0.42), whiteMat);
  whiteDoors.position.set(0, 0.58, 0.08);
  root.add(whiteDoors);

  const cabinGeo = createSculptedCabinGeometry('skyline', L, W);
  root.add(new THREE.Mesh(cabinGeo, glassMat));

  const roof = new THREE.Mesh(new THREE.BoxGeometry(W * 0.68, 0.055, L * 0.24), whiteMat);
  roof.position.set(0, 1.35, L * 0.13);
  root.add(roof);

  // Bullbar dianteiro
  const bullbar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.66, 0.34, 0.14), blackMat);
  bullbar.position.set(0, 0.50, -L * 0.5 - 0.12);
  root.add(bullbar);

  // Barra de Giroflex HDR (dispara Bloom vermelho e azul!)
  const barY = 1.44;
  const redMat = new THREE.MeshStandardMaterial({ color: 0xff1122, emissive: 0xff1122, emissiveIntensity: 5.0 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x0088ff, emissive: 0x0088ff, emissiveIntensity: 5.0 });

  const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.22), redMat);
  redLamp.position.set(-0.26, barY, 0.28);
  root.add(redLamp);

  const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.22), blueMat);
  blueLamp.position.set(0.26, barY, 0.28);
  root.add(blueLamp);

  // Faróis e lanternas emissivas
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff4ff, emissiveIntensity: 3.0 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xff1122, emissive: 0xff1122, emissiveIntensity: 2.8 });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.05), hlMat);
    hl.position.set(sx * 0.62, 0.62, -L * 0.5 - 0.09);
    root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.05), tlMat);
    tl.position.set(sx * 0.60, 0.66, L * 0.5 + 0.09);
    root.add(tl);
  }

  // Sombra de contato
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.45, L * 1.2),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.85, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.032;
  root.add(shadow);

  const wheels = [];
  for (const [x, z] of [[-W * 0.49, -L * 0.31], [W * 0.49, -L * 0.31], [-W * 0.49, L * 0.31], [W * 0.49, L * 0.31]]) {
    const w = createRealisticWheel('#20242c', 0.365, 0.28);
    w.position.set(x, 0.365, z);
    root.add(w);
    wheels.push(w);
  }

  return {
    root,
    wheels,
    updateSiren(time) {
      const phase = Math.floor(time * 9.5) % 2 === 0;
      redMat.emissiveIntensity = phase ? 6.5 : 0.25;
      blueMat.emissiveIntensity = !phase ? 6.5 : 0.25;
    },
  };
}

/**
 * Carros de trânsito NPC esculpidos e leves com pintura clearcoat e luzes HDR
 */
const TRAFFIC_COLORS = [0x2a3b4e, 0x5c2228, 0x224436, 0x5d6470, 0x826a36, 0x382d56, 0x9aa4b2, 0x6b2824];
export function buildTrafficCarMesh(variant = 0) {
  const root = new THREE.Group();
  const isSuv = variant % 3 === 0;
  const L = isSuv ? 4.55 : 4.30;
  const W = isSuv ? 1.88 : 1.78;

  const col = TRAFFIC_COLORS[variant % TRAFFIC_COLORS.length];
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.28, metalness: 0.55, clearcoat: 0.7 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x070d18, roughness: 0.08, metalness: 0.2, clearcoat: 0.9 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.85 });

  const body = new THREE.Mesh(createSculptedChassisGeometry(isSuv ? 'charger' : 'skyline', L, W), bodyMat);
  root.add(body);

  const cabin = new THREE.Mesh(createSculptedCabinGeometry(isSuv ? 'charger' : 'skyline', L, W), glassMat);
  if (isSuv) cabin.scale.set(1, 1.12, 1.15);
  root.add(cabin);

  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff2cf, emissive: 0xffe4a8, emissiveIntensity: 2.5 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xff1522, emissive: 0xff1522, emissiveIntensity: 2.4 });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.04), hlMat);
    hl.position.set(sx * (W * 0.34), 0.60, -L * 0.5 - 0.08);
    root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.04), tlMat);
    tl.position.set(sx * (W * 0.34), 0.64, L * 0.5 + 0.08);
    root.add(tl);
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.4, L * 1.18),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.78, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.032;
  root.add(shadow);

  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-W * 0.48, -L * 0.30], [W * 0.48, -L * 0.30], [-W * 0.48, L * 0.30], [W * 0.48, L * 0.30]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.34, z);
    root.add(w);
  }

  return { root, length: L, width: W };
}
