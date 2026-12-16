import * as THREE from '../vendor/three/three.module.min.js';
import { getCarById, getNeonDef } from './cars-data.js';

// Cache de texturas radiais para neon e halos de luz
let glowTextureCache = null;
export function getGlowTexture() {
  if (glowTextureCache) return glowTextureCache;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.65, 'rgba(255,255,255,0.22)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTextureCache = new THREE.CanvasTexture(c);
  return glowTextureCache;
}

// Textura retangular suave para neon embaixo do carro
let underglowTexCache = null;
function getUnderglowTexture() {
  if (underglowTexCache) return underglowTexCache;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);
  const g = ctx.createRadialGradient(128, 256, 20, 128, 256, 220);
  g.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.18)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  underglowTexCache = new THREE.CanvasTexture(c);
  return underglowTexCache;
}

// Textura de feixe de farol no chão
let headlightBeamTexCache = null;
function getHeadlightBeamTexture() {
  if (headlightBeamTexCache) return headlightBeamTexCache;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0.0, 'rgba(210,235,255,0.55)');
  g.addColorStop(0.45, 'rgba(180,220,255,0.22)');
  g.addColorStop(1.0, 'rgba(150,200,255,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(95, 256);
  ctx.lineTo(161, 256);
  ctx.lineTo(250, 0);
  ctx.lineTo(6, 0);
  ctx.closePath();
  ctx.fill();
  headlightBeamTexCache = new THREE.CanvasTexture(c);
  return headlightBeamTexCache;
}

// Gera textura lateral personalizada (incluindo o livery icônico do Skyline R34 do Brian!)
function createSideLiveryTexture(carDef, paintHex, liveryStyle) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');

  // Base da pintura metálica
  ctx.fillStyle = paintHex;
  ctx.fillRect(0, 0, 512, 160);

  // Leve gradiente metálico
  const shine = ctx.createLinearGradient(0, 0, 0, 160);
  shine.addColorStop(0, 'rgba(255,255,255,0.18)');
  shine.addColorStop(0.45, 'rgba(255,255,255,0.03)');
  shine.addColorStop(0.55, 'rgba(0,0,0,0.08)');
  shine.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, 512, 160);

  if (liveryStyle === 'clean') {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  if (liveryStyle === 'signature') {
    if (carDef.bodyType === 'skyline') {
      // Livery icônico do Nissan Skyline GT-R R34 do Brian (2 Fast 2 Furious)
      // Duas faixas azuis elétricas que sobem em degrau da frente para a traseira + linhas geométricas
      ctx.fillStyle = '#0055ff';
      // Faixa inferior azul
      ctx.fillRect(10, 108, 492, 18);
      // Faixa superior azul com degrau estilizado na porta
      ctx.beginPath();
      ctx.moveTo(15, 92);
      ctx.lineTo(175, 92);
      ctx.lineTo(205, 62);
      ctx.lineTo(498, 62);
      ctx.lineTo(498, 84);
      ctx.lineTo(216, 84);
      ctx.lineTo(186, 104);
      ctx.lineTo(15, 104);
      ctx.closePath();
      ctx.fill();

      // Detalhe ciano/elétrico brilhante nas bordas
      ctx.fillStyle = '#00ccff';
      ctx.fillRect(15, 127, 482, 4);
      ctx.beginPath();
      ctx.moveTo(206, 56);
      ctx.lineTo(498, 56);
      ctx.lineTo(498, 61);
      ctx.lineTo(206, 61);
      ctx.closePath();
      ctx.fill();

      // Recortes geométricos icônicos tipo "pente/quadradinhos" azuis atrás da roda dianteira
      ctx.fillStyle = '#0044dd';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(110 + i * 16, 68 + (i % 2) * 8, 10, 18);
      }
      // Badge lateral estilizado
      ctx.fillStyle = '#e8f4ff';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('GT-R  R34', 392, 48);
    } else if (carDef.bodyType === 'supra') {
      // Decalque verde/prata agressivo estilo Supra do 1º filme
      ctx.fillStyle = '#1fe050';
      ctx.beginPath();
      ctx.moveTo(90, 120);
      ctx.lineTo(220, 48);
      ctx.lineTo(310, 62);
      ctx.lineTo(245, 98);
      ctx.lineTo(410, 42);
      ctx.lineTo(455, 85);
      ctx.lineTo(330, 126);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (carDef.bodyType === 'eclipse') {
      // Faixas diagonais azuis e prateadas estilo Eclipse verde
      ctx.fillStyle = '#0066ff';
      ctx.beginPath();
      ctx.moveTo(40, 140);
      ctx.lineTo(190, 40);
      ctx.lineTo(295, 40);
      ctx.lineTo(155, 140);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d8e4f0';
      ctx.beginPath();
      ctx.moveTo(190, 140);
      ctx.lineTo(325, 45);
      ctx.lineTo(375, 45);
      ctx.lineTo(240, 140);
      ctx.closePath();
      ctx.fill();
    } else if (carDef.bodyType === 'rx7') {
      // Grafismo esportivo cinza/preto estilo RX-7 do Dom
      ctx.fillStyle = '#181a20';
      ctx.beginPath();
      ctx.moveTo(60, 130);
      ctx.lineTo(260, 50);
      ctx.lineTo(460, 75);
      ctx.lineTo(430, 115);
      ctx.lineTo(250, 95);
      ctx.lineTo(100, 142);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d4dde8';
      ctx.lineWidth = 5;
      ctx.stroke();
    } else if (carDef.bodyType === 's2000') {
      // Grafismo anime/street branco e magenta da Suki
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(80 + i * 95, 130);
        ctx.lineTo(135 + i * 95, 45);
        ctx.lineTo(165 + i * 95, 45);
        ctx.lineTo(115 + i * 95, 130);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#ff0077';
      ctx.fillRect(20, 115, 472, 10);
    } else {
      // Charger R/T: faixa lateral sutil R/T
      ctx.fillStyle = '#c8d0dc';
      ctx.fillRect(390, 40, 14, 90);
      ctx.fillRect(410, 40, 6, 90);
    }
  } else if (liveryStyle === 'racing') {
    ctx.fillStyle = carDef.defaults.accent || '#00aaff';
    ctx.fillRect(0, 88, 512, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 106, 512, 6);
  } else if (liveryStyle === 'tribal') {
    ctx.fillStyle = '#11151d';
    ctx.beginPath();
    ctx.moveTo(30, 115);
    ctx.lineTo(170, 50);
    ctx.lineTo(240, 82);
    ctx.lineTo(360, 42);
    ctx.lineTo(480, 96);
    ctx.lineTo(340, 118);
    ctx.lineTo(220, 98);
    ctx.lineTo(95, 135);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = carDef.defaults.accent || '#00ddff';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Gera textura superior (capô e teto) com faixas duplas do Skyline R34 ou faixas racing
function createTopLiveryTexture(carDef, paintHex, liveryStyle) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = paintHex;
  ctx.fillRect(0, 0, 256, 512);

  if (liveryStyle === 'signature' && carDef.bodyType === 'skyline') {
    // Duas listras azuis icônicas no capô e porta-malas do Skyline R34 do Brian!
    ctx.fillStyle = '#0055ff';
    ctx.fillRect(92, 0, 28, 512);
    ctx.fillRect(136, 0, 28, 512);
    // Filete ciano interno
    ctx.fillStyle = '#00ccff';
    ctx.fillRect(88, 0, 3, 512);
    ctx.fillRect(165, 0, 3, 512);
  } else if (liveryStyle === 'racing') {
    ctx.fillStyle = carDef.defaults.accent || '#00aaff';
    ctx.fillRect(96, 0, 24, 512);
    ctx.fillRect(136, 0, 24, 512);
  } else if (liveryStyle === 'signature' && carDef.bodyType === 'eclipse') {
    // Faixa preta/azul central esportiva
    ctx.fillStyle = '#11151d';
    ctx.fillRect(104, 0, 48, 220);
    ctx.fillStyle = '#0077ff';
    ctx.fillRect(98, 0, 6, 512);
    ctx.fillRect(152, 0, 6, 512);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWheel(rimColorHex, radius = 0.36, width = 0.28) {
  const wheelGroup = new THREE.Group();

  // Pneu de borracha escura
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 0.85,
    metalness: 0.1,
  });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  wheelGroup.add(tire);

  // Aro metálico externo
  const rimGeo = new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width + 0.015, 16);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColorHex,
    roughness: 0.25,
    metalness: 0.85,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  wheelGroup.add(rim);

  // Raios da roda (5 raios JDM visíveis ao girar)
  const spokeMat = new THREE.MeshStandardMaterial({
    color: rimColorHex,
    roughness: 0.2,
    metalness: 0.9,
  });
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.025, radius * 1.24, 0.055),
      spokeMat
    );
    spoke.rotation.x = (i * Math.PI) / 5;
    wheelGroup.add(spoke);
  }

  // Disco de freio + pinça vermelha esportiva
  const hubGeo = new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.03, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xcc1122, roughness: 0.4, metalness: 0.6 });
  const hub = new THREE.Mesh(hubGeo, hubMat);
  wheelGroup.add(hub);

  return wheelGroup;
}

/**
 * Constrói o modelo 3D completo de um carro jogável ou rival.
 * Frente = -Z, Traseira = +Z, Esquerda = -X, Direita = +X.
 */
export function buildPlayerCarMesh(carId, custom = {}) {
  const carDef = getCarById(carId);
  const paintHex = custom.paint || carDef.defaults.paint;
  const neonId = custom.neon ?? carDef.defaults.neon;
  const rimHex = custom.rims || carDef.defaults.rims;
  const livery = custom.livery || carDef.defaults.livery;
  const spoiler = custom.spoiler || carDef.defaults.spoiler;

  const { length: L, width: W, height: H } = carDef.dimensions;
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group(); // Permite inclinação de suspensão/aceleração/curva
  root.add(bodyTilt);

  const sideTex = createSideLiveryTexture(carDef, paintHex, livery);
  const topTex = createTopLiveryTexture(carDef, paintHex, livery);

  const basePaintMat = new THREE.MeshStandardMaterial({
    color: paintHex,
    roughness: 0.28,
    metalness: 0.36,
  });
  const sidePaintMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    roughness: 0.26,
    metalness: 0.36,
  });
  const topPaintMat = new THREE.MeshStandardMaterial({
    map: topTex,
    roughness: 0.26,
    metalness: 0.36,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x171a20,
    roughness: 0.35,
    metalness: 0.55,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1628,
    roughness: 0.08,
    metalness: 0.92,
    emissive: 0x040b18,
    emissiveIntensity: 0.4,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdde6f2,
    roughness: 0.15,
    metalness: 0.95,
  });

  // 1. Chassi / Corpo Principal (6 materiais para aplicar texturas laterais e de topo corretamente)
  // Ordem BoxGeometry: +X, -X, +Y, -Y, +Z, -Z
  const lowerH = H * 0.44;
  const lowerGeo = new THREE.BoxGeometry(W, lowerH, L);
  const lowerMats = [
    sidePaintMat, // +X direita
    sidePaintMat, // -X esquerda
    topPaintMat,  // +Y topo (capô / porta-malas)
    carbonMat,    // -Y fundo
    basePaintMat, // +Z traseira
    basePaintMat, // -Z dianteira
  ];
  const lowerBody = new THREE.Mesh(lowerGeo, lowerMats);
  lowerBody.position.y = 0.34 + lowerH * 0.5;
  bodyTilt.add(lowerBody);

  // Saias laterais esportivas + difusores
  const skirtGeo = new THREE.BoxGeometry(W + 0.08, 0.14, L * 0.62);
  const skirt = new THREE.Mesh(skirtGeo, carbonMat);
  skirt.position.set(0, 0.28, 0.05);
  bodyTilt.add(skirt);

  // Para-choque dianteiro agressivo (splitter + intercooler visível estilo R34)
  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.14, 0.36), carbonMat);
  frontLip.position.set(0, 0.27, -L * 0.5 - 0.04);
  bodyTilt.add(frontLip);

  const intercooler = new THREE.Mesh(
    new THREE.BoxGeometry(W * 0.52, 0.22, 0.08),
    chromeMat
  );
  intercooler.position.set(0, 0.38, -L * 0.5 - 0.02);
  bodyTilt.add(intercooler);

  // Grade frontal escura acima do intercooler
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(W * 0.46, 0.14, 0.06),
    carbonMat
  );
  grille.position.set(0, 0.58, -L * 0.5 - 0.01);
  bodyTilt.add(grille);

  // 2. Cabine (diferenciada por modelo de carro)
  const cabinW = W * 0.84;
  const cabinH = H * 0.40;
  let cabinL = L * 0.46;
  let cabinZ = 0.22;

  if (carDef.bodyType === 'charger') {
    cabinL = L * 0.44;
    cabinZ = 0.38;
  } else if (carDef.bodyType === 'supra' || carDef.bodyType === 'rx7') {
    cabinL = L * 0.48;
    cabinZ = 0.30;
  } else if (carDef.bodyType === 's2000') {
    cabinL = L * 0.36;
    cabinZ = 0.28;
  }

  if (carDef.bodyType === 's2000') {
    // Conversível Roadster: para-brisa inclinado + interior + santo-antônio duplo
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(cabinW, cabinH * 0.85, 0.10), glassMat);
    windshield.position.set(0, 0.34 + lowerH + cabinH * 0.35, -0.35);
    windshield.rotation.x = 0.48;
    bodyTilt.add(windshield);

    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.92, 0.18, cabinL), carbonMat);
    cockpit.position.set(0, 0.34 + lowerH + 0.02, cabinZ);
    bodyTilt.add(cockpit);

    for (const sx of [-0.36, 0.36]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 8, 16, Math.PI), chromeMat);
      hoop.position.set(sx, 0.34 + lowerH + 0.16, cabinZ + 0.45);
      bodyTilt.add(hoop);
    }
  } else {
    // Cabine fechada esportiva com vidros escurecidos e teto pintado
    const cabinMats = [glassMat, glassMat, topPaintMat, carbonMat, glassMat, glassMat];
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabinW, cabinH, cabinL), cabinMats);
    cabin.position.set(0, 0.34 + lowerH + cabinH * 0.46, cabinZ);
    bodyTilt.add(cabin);

    // Para-brisa dianteiro inclinado suave
    const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.98, 0.09, cabinH * 1.45), glassMat);
    frontSlope.position.set(0, 0.34 + lowerH + cabinH * 0.46, cabinZ - cabinL * 0.5 - 0.16);
    frontSlope.rotation.x = -0.62;
    bodyTilt.add(frontSlope);

    // Vidro traseiro fastback inclinado
    const rearSlope = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.98, 0.09, cabinH * 1.55), glassMat);
    rearSlope.position.set(0, 0.34 + lowerH + cabinH * 0.45, cabinZ + cabinL * 0.5 + 0.20);
    rearSlope.rotation.x = 0.55;
    bodyTilt.add(rearSlope);

    // Entrada de ar no teto para o Eclipse GSX
    if (carDef.bodyType === 'eclipse') {
      const roofScoop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.46), carbonMat);
      roofScoop.position.set(0, 0.34 + lowerH + cabinH + 0.03, cabinZ - 0.15);
      bodyTilt.add(roofScoop);
    }
  }

  // Supercharger (Blower) cromado saindo do capô no Dodge Charger R/T do Dom!
  if (carDef.bodyType === 'charger') {
    const blowerBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.72), chromeMat);
    blowerBase.position.set(0, 0.34 + lowerH + 0.18, -L * 0.24);
    bodyTilt.add(blowerBase);

    const intakeMat = new THREE.MeshStandardMaterial({
      color: 0xcc1122,
      emissive: 0x330000,
      roughness: 0.3,
      metalness: 0.5,
    });
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.34), intakeMat);
    intake.position.set(0, 0.34 + lowerH + 0.38, -L * 0.28);
    bodyTilt.add(intake);
  }

  // Capô com ressalto esportivo / entradas de ar no Skyline R34 e Supra
  if (carDef.bodyType === 'skyline' || carDef.bodyType === 'supra') {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.38), carbonMat);
    vent.position.set(0, 0.34 + lowerH + 0.02, -L * 0.25);
    bodyTilt.add(vent);
  }

  // Retrovisores laterais
  for (const sx of [-1, 1]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.09, 0.14), basePaintMat);
    mirror.position.set(sx * (W * 0.5 + 0.07), 0.34 + lowerH + 0.06, -L * 0.08);
    bodyTilt.add(mirror);
  }

  // 3. Aerofólio (customizável)
  if (spoiler !== 'none') {
    const spGroup = new THREE.Group();
    const rearZ = L * 0.5 - 0.22;
    const deckY = 0.34 + lowerH;
    if (spoiler === 'gt') {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 1.02, 0.06, 0.30), carbonMat);
      wing.position.set(0, deckY + 0.42, rearZ);
      wing.rotation.x = 0.12;
      spGroup.add(wing);

      for (const sx of [-0.52, 0.52]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.16), carbonMat);
        strut.position.set(sx, deckY + 0.21, rearZ);
        spGroup.add(strut);
      }
      for (const sx of [-W * 0.51, W * 0.51]) {
        const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.36), basePaintMat);
        endplate.position.set(sx, deckY + 0.42, rearZ);
        spGroup.add(endplate);
      }
    } else if (spoiler === 'double') {
      for (const dy of [0.24, 0.44]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.98, 0.05, 0.25), carbonMat);
        wing.position.set(0, deckY + dy, rearZ);
        spGroup.add(wing);
      }
      for (const sx of [-0.58, 0.58]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.18), carbonMat);
        strut.position.set(sx, deckY + 0.23, rearZ);
        spGroup.add(strut);
      }
    } else if (spoiler === 'lip') {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.08, 0.22), carbonMat);
      lip.position.set(0, deckY + 0.06, rearZ + 0.06);
      lip.rotation.x = 0.22;
      spGroup.add(lip);
    }
    bodyTilt.add(spGroup);
  }

  // 4. Faróis Dianteiros Xenon + Feixes de luz no chão
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xe6f6ff });
  const glowTex = getGlowTexture();
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.06), headlightMat);
    hl.position.set(sx * (W * 0.33), 0.34 + lowerH * 0.62, -L * 0.5 - 0.01);
    bodyTilt.add(hl);

    // Halo sprite de farol
    const haloMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbbeeff,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(0.95, 0.65, 1);
    halo.position.set(sx * (W * 0.33), 0.34 + lowerH * 0.62, -L * 0.5 - 0.08);
    bodyTilt.add(halo);
  }

  // Feixes de farol projetados no asfalto à frente (-Z)
  const beamMat = new THREE.MeshBasicMaterial({
    map: getHeadlightBeamTexture(),
    color: 0xcceeff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamPlane = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.4, 14), beamMat);
  beamPlane.rotation.x = -Math.PI / 2;
  beamPlane.position.set(0, 0.06, -L * 0.5 - 7.0);
  root.add(beamPlane);

  // 5. Lanternas Traseiras (4 círculos vermelhos icônicos no Skyline R34!)
  const brakeLightMats = [];
  const rearZ = L * 0.5 + 0.015;
  const tailY = 0.34 + lowerH * 0.62;

  if (carDef.bodyType === 'skyline') {
    // As 4 icônicas lanternas redondas do Nissan Skyline GT-R R34!
    const circles = [
      { x: -W * 0.34, r: 0.115 },
      { x: -W * 0.19, r: 0.092 },
      { x:  W * 0.19, r: 0.092 },
      { x:  W * 0.34, r: 0.115 },
    ];
    for (const ci of circles) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xff1122 });
      brakeLightMats.push(mat);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(ci.r, ci.r, 0.04, 16), mat);
      cyl.rotation.x = Math.PI / 2;
      cyl.position.set(ci.x, tailY, rearZ);
      bodyTilt.add(cyl);

      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xff1e2d,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      halo.scale.set(ci.r * 5.2, ci.r * 5.2, 1);
      halo.position.set(ci.x, tailY, rearZ + 0.06);
      bodyTilt.add(halo);
    }
  } else {
    // Lanternas esportivas horizontais brilhantes para os outros carros
    for (const sx of [-1, 1]) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xff1122 });
      brakeLightMats.push(mat);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.13, 0.05), mat);
      tl.position.set(sx * (W * 0.31), tailY, rearZ);
      bodyTilt.add(tl);

      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xff1e2d,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      halo.scale.set(1.0, 0.65, 1);
      halo.position.set(sx * (W * 0.31), tailY, rearZ + 0.06);
      bodyTilt.add(halo);
    }
  }

  // Placa traseira luminosa
  const plateMat = new THREE.MeshBasicMaterial({ color: 0xe6f2ff });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.02), plateMat);
  plate.position.set(0, 0.44, rearZ);
  bodyTilt.add(plate);

  // 6. Escapamentos esportivos + Chamas de Nitro!
  const nitroFlames = [];
  const exhaustPositions = carDef.bodyType === 'charger' || carDef.bodyType === 's2000'
    ? [-0.52, 0.52]
    : [0.48, 0.64]; // Escapamento duplo lateral JDM
  for (const ex of exhaustPositions) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.24, 10), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.27, L * 0.5 + 0.06);
    bodyTilt.add(pipe);

    // Cone externo azul de chama do nitro
    const flameGroup = new THREE.Group();
    const outerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 1.35, 10),
      new THREE.MeshBasicMaterial({
        color: 0x00aaff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    outerCone.rotation.x = Math.PI / 2;
    outerCone.position.z = 0.68;
    flameGroup.add(outerCone);

    const innerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.85, 8),
      new THREE.MeshBasicMaterial({
        color: 0xd8f8ff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    innerCone.rotation.x = Math.PI / 2;
    innerCone.position.z = 0.44;
    flameGroup.add(innerCone);

    flameGroup.position.set(ex, 0.27, L * 0.5 + 0.14);
    flameGroup.visible = false;
    bodyTilt.add(flameGroup);
    nitroFlames.push(flameGroup);
  }

  // 7. Neon Underglow (NFS Underground 2!)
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
    new THREE.PlaneGeometry(W * 2.25, L * 1.55),
    underglowMat
  );
  underglowPlane.rotation.x = -Math.PI / 2;
  underglowPlane.position.y = 0.05;
  root.add(underglowPlane);

  // Tubos de neon brilhantes sob as saias laterais
  const neonTubeMat = new THREE.MeshBasicMaterial({ color: neonDef.hex });
  const neonTubes = [];
  for (const sx of [-1, 1]) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, L * 0.68), neonTubeMat);
    tube.position.set(sx * (W * 0.48), 0.20, 0.05);
    tube.visible = neonEnabled;
    bodyTilt.add(tube);
    neonTubes.push(tube);
  }

  // Luz pontual sutil para refletir a cor do neon no asfalto próximo
  const neonLight = new THREE.PointLight(neonDef.hex, neonEnabled ? 2.4 : 0, 10, 1.6);
  neonLight.position.set(0, 0.55, 0);
  root.add(neonLight);

  // 8. Rodas (4 rodas: 2 dianteiras com pivô de esterçamento + 2 traseiras)
  const wheelY = 0.36;
  const frontWheelZ = -L * 0.31;
  const rearWheelZ = L * 0.31;
  const wheelX = W * 0.50;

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
    const wMesh = createWheel(rimHex, 0.36, 0.28);
    pivot.add(wMesh);
    root.add(pivot);
    spinMeshes.push(wMesh);
    if (isFront) frontPivots.push(pivot);
  }

  return {
    root,
    bodyTilt,
    frontPivots,
    spinMeshes,
    nitroFlames,
    brakeLightMats,
    underglowPlane,
    underglowMat,
    neonTubes,
    neonLight,
    carDef,
    setNitroActive(active, time) {
      for (const f of nitroFlames) {
        f.visible = active;
        if (active) {
          const pulse = 0.82 + Math.sin(time * 55) * 0.28 + Math.random() * 0.18;
          f.scale.set(1, 1, pulse);
        }
      }
    },
    setBraking(braking) {
      const col = braking ? 0xff4444 : 0xcc0a18;
      for (const m of brakeLightMats) m.color.setHex(col);
    },
    updateWheels(steerAngle, speedMs, dt) {
      for (const p of frontPivots) p.rotation.y = steerAngle * 0.52;
      const dRot = (speedMs / 0.36) * dt;
      for (const w of spinMeshes) w.rotation.x -= dRot;
    },
  };
}

/**
 * Constrói uma Viatura Policial estilosa com giroflex animado vermelho e azul!
 */
export function buildPoliceCarMesh() {
  const root = new THREE.Group();
  const L = 4.75, W = 1.92, H = 1.38;

  const blackMat = new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.28, metalness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xedf2f8, roughness: 0.28, metalness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x091322, roughness: 0.1, metalness: 0.9 });

  // Corpo preto frente/traseira + portas brancas
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(W, H * 0.46, L), blackMat);
  mainBody.position.y = 0.36 + H * 0.23;
  root.add(mainBody);

  const whiteDoors = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, H * 0.42, L * 0.44), whiteMat);
  whiteDoors.position.set(0, 0.36 + H * 0.23, 0.1);
  root.add(whiteDoors);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(W * 0.84, H * 0.42, L * 0.46),
    [glassMat, glassMat, whiteMat, blackMat, glassMat, glassMat]
  );
  cabin.position.set(0, 0.36 + H * 0.46 + H * 0.18, 0.18);
  root.add(cabin);

  // Para-choque bullbar dianteiro policial
  const bullbar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.68, 0.36, 0.16), blackMat);
  bullbar.position.set(0, 0.52, -L * 0.5 - 0.08);
  root.add(bullbar);

  // Barra de giroflex no teto
  const barY = 0.36 + H * 0.86 + 0.08;
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff1122 });
  const blueMat = new THREE.MeshBasicMaterial({ color: 0x0077ff });

  const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), redMat);
  redLamp.position.set(-0.26, barY, 0.12);
  root.add(redLamp);

  const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), blueMat);
  blueLamp.position.set(0.26, barY, 0.12);
  root.add(blueLamp);

  const glowTex = getGlowTexture();
  const redHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xff1122, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  redHalo.scale.set(2.4, 2.4, 1);
  redHalo.position.set(-0.32, barY + 0.05, 0.12);
  root.add(redHalo);

  const blueHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x0088ff, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  blueHalo.scale.set(2.4, 2.4, 1);
  blueHalo.position.set(0.32, barY + 0.05, 0.12);
  root.add(blueHalo);

  // Faróis e lanternas
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xff1122 });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.05), hlMat);
    hl.position.set(sx * 0.62, 0.68, -L * 0.5 - 0.01);
    root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.05), tlMat);
    tl.position.set(sx * 0.60, 0.68, L * 0.5 + 0.01);
    root.add(tl);
  }

  // Rodas
  const wheels = [];
  for (const [x, z] of [[-W * 0.5, -L * 0.3], [W * 0.5, -L * 0.3], [-W * 0.5, L * 0.3], [W * 0.5, L * 0.3]]) {
    const w = createWheel('#1e222a', 0.36, 0.26);
    w.position.set(x, 0.36, z);
    root.add(w);
    wheels.push(w);
  }

  return {
    root,
    wheels,
    updateSiren(time) {
      const phase = Math.floor(time * 9) % 2 === 0;
      redHalo.visible = phase;
      blueHalo.visible = !phase;
      redMat.color.setHex(phase ? 0xff2233 : 0x440008);
      blueMat.color.setHex(!phase ? 0x0099ff : 0x001844);
    },
  };
}

/**
 * Constrói carro de trânsito NPC leve e estilizado
 */
const TRAFFIC_COLORS = [0x334455, 0x553333, 0x2c4838, 0x6a6e75, 0x8a7240, 0x3b3556, 0x8f9aa6, 0x5c2b29];
export function buildTrafficCarMesh(variant = 0) {
  const root = new THREE.Group();
  const isSuv = variant % 3 === 0;
  const L = isSuv ? 4.5 : 4.2;
  const W = isSuv ? 1.88 : 1.76;
  const H = isSuv ? 1.56 : 1.32;

  const col = TRAFFIC_COLORS[variant % TRAFFIC_COLORS.length];
  const bodyMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0d1522, roughness: 0.15, metalness: 0.8 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H * 0.45, L), bodyMat);
  body.position.y = 0.34 + H * 0.225;
  root.add(body);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(W * 0.85, H * 0.42, isSuv ? L * 0.66 : L * 0.48), glassMat);
  cabin.position.set(0, 0.34 + H * 0.45 + H * 0.19, isSuv ? 0.15 : 0.1);
  root.add(cabin);

  // Faróis amarelados + lanternas vermelhas
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xff1522 });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.04), hlMat);
    hl.position.set(sx * (W * 0.34), 0.64, -L * 0.5 - 0.01);
    root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.04), tlMat);
    tl.position.set(sx * (W * 0.34), 0.64, L * 0.5 + 0.01);
    root.add(tl);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-W * 0.48, -L * 0.3], [W * 0.48, -L * 0.3], [-W * 0.48, L * 0.3], [W * 0.48, L * 0.3]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.34, z);
    root.add(w);
  }

  return { root, length: L, width: W };
}
