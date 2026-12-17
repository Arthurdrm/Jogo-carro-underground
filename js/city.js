import * as THREE from '../vendor/three/three.module.min.js';
import { getGlowTexture } from './car-builder.js';

export const CITY_CONFIG = {
  gridStep: 150,
  gridLines: [-375, -225, -75, 75, 225, 375],
  roadWidth: 26,
  sidewalkWidth: 4.5,
  mapHalfSize: 440,
};

// Asfalto urbano fotorrealista 1024x1024: agregado mineral, micro-trincas e poças espelhadas
function createWetAsphaltMaps() {
  const size = 1024;
  const diffC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  diffC.width = roughC.width = size;
  diffC.height = roughC.height = size;

  const dctx = diffC.getContext('2d');
  const rctx = roughC.getContext('2d');

  dctx.fillStyle = '#13161c';
  dctx.fillRect(0, 0, size, size);

  rctx.fillStyle = 'rgb(165,165,165)';
  rctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 13 + Math.floor(Math.random() * 24);
    dctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    dctx.fillRect(x, y, 2, 2);

    const rv = 125 + Math.floor(Math.random() * 80);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, y, 2, 2);
  }

  // Poças de água irregulares espelhadas
  for (let i = 0; i < 28; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rx = 34 + Math.random() * 90;
    const ry = 28 + Math.random() * 80;
    const rot = Math.random() * Math.PI;

    rctx.save();
    rctx.translate(x, y);
    rctx.rotate(rot);
    const rg = rctx.createRadialGradient(0, 0, 4, 0, 0, Math.max(rx, ry));
    rg.addColorStop(0.0, 'rgb(8,8,8)');
    rg.addColorStop(0.6, 'rgb(28,28,28)');
    rg.addColorStop(1.0, 'rgba(165,165,165,0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    rctx.fill();
    rctx.restore();

    dctx.save();
    dctx.translate(x, y);
    dctx.rotate(rot);
    const dg = dctx.createRadialGradient(0, 0, 4, 0, 0, Math.max(rx, ry));
    dg.addColorStop(0.0, 'rgba(8,12,20,0.42)');
    dg.addColorStop(1.0, 'rgba(8,12,20,0)');
    dctx.fillStyle = dg;
    dctx.beginPath();
    dctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    dctx.fill();
    dctx.restore();
  }

  const map = new THREE.CanvasTexture(diffC);
  const roughnessMap = new THREE.CanvasTexture(roughC);
  for (const t of [map, roughnessMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(34, 34);
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, roughnessMap };
}

// Avenida realista: asfalto desgastado, trilho polido dos pneus, tampa de bueiro, faixas com desgaste sutil
function createWetRoadMaps() {
  const w = 512, h = 1024;
  const diffC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  diffC.width = roughC.width = w;
  diffC.height = roughC.height = h;

  const dctx = diffC.getContext('2d');
  const rctx = roughC.getContext('2d');

  dctx.fillStyle = '#151920';
  dctx.fillRect(0, 0, w, h);

  rctx.fillStyle = 'rgb(155,155,155)';
  rctx.fillRect(0, 0, w, h);

  // Marcas longitudinais escuras e polidas onde os carros trafegam
  for (const lx of [92, 168, 344, 420]) {
    const tg = dctx.createLinearGradient(lx - 26, 0, lx + 26, 0);
    tg.addColorStop(0, 'rgba(10,12,16,0)');
    tg.addColorStop(0.5, 'rgba(8,10,14,0.35)');
    tg.addColorStop(1, 'rgba(10,12,16,0)');
    dctx.fillStyle = tg;
    dctx.fillRect(lx - 26, 0, 52, h);

    rctx.fillStyle = 'rgba(72,72,72,0.55)';
    rctx.fillRect(lx - 18, 0, 36, h);
  }

  // Poças d'água reflexivas nas pistas
  for (let i = 0; i < 16; i++) {
    const px = 40 + Math.random() * (w - 80);
    const py = Math.random() * h;
    const rx = 24 + Math.random() * 52;
    const ry = 46 + Math.random() * 95;
    const rg = rctx.createRadialGradient(px, py, 3, px, py, ry);
    rg.addColorStop(0.0, 'rgb(6,6,6)');
    rg.addColorStop(0.65, 'rgb(24,24,24)');
    rg.addColorStop(1.0, 'rgba(155,155,155,0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    rctx.fill();
  }

  // Textura granulada realista do pavimento
  for (let i = 0; i < 9500; i++) {
    const v = 16 + Math.floor(Math.random() * 24);
    dctx.fillStyle = `rgba(${v},${v + 1},${v + 4},0.48)`;
    dctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  // Guias laterais brancas + linha dupla amarela + tracejadas brancas
  dctx.fillStyle = 'rgba(205, 212, 222, 0.72)';
  dctx.fillRect(14, 0, 8, h);
  dctx.fillRect(490, 0, 8, h);

  dctx.fillStyle = '#d99c1a';
  dctx.fillRect(246, 0, 7, h);
  dctx.fillRect(259, 0, 7, h);

  dctx.fillStyle = 'rgba(220, 228, 238, 0.65)';
  for (let y = 24; y < h; y += 128) {
    dctx.fillRect(130, y, 7, 62);
    dctx.fillRect(375, y, 7, 62);
  }

  // Tampas de bueiro metálicas ocasionais
  for (const my of [260, 780]) {
    dctx.fillStyle = '#252a34';
    dctx.beginPath();
    dctx.arc(82, my, 11, 0, Math.PI * 2);
    dctx.fill();
    dctx.strokeStyle = '#11151d';
    dctx.lineWidth = 2;
    dctx.stroke();
  }

  const map = new THREE.CanvasTexture(diffC);
  const roughnessMap = new THREE.CanvasTexture(roughC);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, roughnessMap };
}

// Textura de cruzamento com faixas de pedestres (zebras) e linhas de retenção reais!
function createIntersectionTexture() {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#161a22';
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 4000; i++) {
    const v = 16 + Math.floor(Math.random() * 20);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.4)`;
    ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }

  // Faixas de pedestres nos 4 lados do cruzamento
  ctx.fillStyle = 'rgba(210, 218, 228, 0.58)';
  for (let p = 52; p <= s - 68; p += 28) {
    ctx.fillRect(p, 16, 14, 46);      // Norte
    ctx.fillRect(p, s - 62, 14, 46);  // Sul
    ctx.fillRect(16, p, 46, 14);      // Oeste
    ctx.fillRect(s - 62, p, 46, 14);  // Leste
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Textura realista de calçada em blocos de concreto urbano
function createSidewalkMaps() {
  const s = 512;
  const diffC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  diffC.width = roughC.width = s;
  diffC.height = roughC.height = s;

  const dctx = diffC.getContext('2d');
  const rctx = roughC.getContext('2d');

  dctx.fillStyle = '#2b303a';
  dctx.fillRect(0, 0, s, s);
  rctx.fillStyle = 'rgb(160,160,160)';
  rctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 6500; i++) {
    const v = 32 + Math.floor(Math.random() * 26);
    dctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    dctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }

  // Juntas de placas de concreto (grade 64px)
  dctx.strokeStyle = 'rgba(10, 12, 16, 0.55)';
  dctx.lineWidth = 2;
  for (let p = 0; p <= s; p += 64) {
    dctx.beginPath(); dctx.moveTo(p, 0); dctx.lineTo(p, s); dctx.stroke();
    dctx.beginPath(); dctx.moveTo(0, p); dctx.lineTo(s, p); dctx.stroke();
  }

  // Poças sutis na calçada
  for (let i = 0; i < 8; i++) {
    const x = Math.random() * s, y = Math.random() * s, r = 26 + Math.random() * 55;
    const rg = rctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, 'rgb(18,18,18)');
    rg.addColorStop(1, 'rgba(160,160,160,0)');
    rctx.fillStyle = rg;
    rctx.beginPath(); rctx.arc(x, y, r, 0, Math.PI * 2); rctx.fill();
  }

  const map = new THREE.CanvasTexture(diffC);
  const roughnessMap = new THREE.CanvasTexture(roughC);
  map.wrapS = map.wrapT = roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);
  roughnessMap.repeat.set(8, 8);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, roughnessMap };
}

/**
 * Gera texturas arquitetônicas PBR fotorrealistas em 1024x1024 (map + roughnessMap + emissiveMap + bumpMap):
 *  - Estilo 0: Arranha-céu Cortina de Vidro Corporativo (vidros espelhados, mullions metálicos, escritórios realistas)
 *  - Estilo 1: Edifício Moderno de Concreto & Vidro com faixas de lajes horizontais e apartamentos
 *  - Estilo 2: Hotel / Torre Residencial de Granito Escuro com janelas amplas e lobby iluminado
 * ZERO quadradinhos neon saturados artificiais: iluminação interna realista (2700K–4500K)!
 */
function createPhotorealBuildingMaps(seed, styleType) {
  const W = 512, H = 1024;
  const diffC = document.createElement('canvas');
  const emC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  const bumpC = document.createElement('canvas');

  for (const cv of [diffC, emC, roughC, bumpC]) {
    cv.width = W;
    cv.height = H;
  }

  const dctx = diffC.getContext('2d');
  const ectx = emC.getContext('2d');
  const rctx = roughC.getContext('2d');
  const bctx = bumpC.getContext('2d');

  let s = (seed + 7) * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  // Paletas arquitetônicas reais (vidro azul-grafite, granito escuro, concreto urbano)
  const wallTones = ['#161c24', '#1d222b', '#23262e', '#1a2028', '#25211e'];
  const glassTones = ['#0b1622', '#0d1a28', '#101b24', '#09131d'];
  const wallCol = wallTones[seed % wallTones.length];
  const glassCol = glassTones[seed % glassTones.length];

  dctx.fillStyle = styleType === 0 ? '#141b24' : wallCol;
  dctx.fillRect(0, 0, W, H);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  // Rugosidade: concreto/granito fosco (~195), vidro super liso refletivo (~22)!
  rctx.fillStyle = styleType === 0 ? 'rgb(40,40,40)' : 'rgb(185,185,185)';
  rctx.fillRect(0, 0, W, H);

  bctx.fillStyle = 'rgb(160,160,160)';
  bctx.fillRect(0, 0, W, H);

  // Textura sutil de concreto / pedra na fachada
  if (styleType !== 0) {
    for (let i = 0; i < 6000; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const v = Math.random() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
      dctx.fillStyle = v;
      dctx.fillRect(x, y, 2, 2);
    }
  }

  // Temperaturas reais de lâmpadas internas (nada de rosa/verde neon nas janelas!)
  const realIndoorLights = [
    '#ffdfa8', // 2700K branco quente residencial
    '#ffe8c2', // 3000K hotel / sala
    '#fff2dc', // 3500K escritório quente
    '#dceeff', // 4500K escritório neutro / monitor
    '#f5cb86', // abajur âmbar
  ];

  const floors = styleType === 0 ? 28 : 22;
  const cols = styleType === 0 ? 12 : 8;
  const groundH = 88; // Altura do térreo comercial (Podium)
  const usableH = H - groundH;
  const floorH = usableH / floors;
  const colW = W / cols;

  // Desenha andares superiores
  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;
    // Laje horizontal estrutural entre andares
    const slabH = styleType === 0 ? 4 : Math.max(8, floorH * 0.24);
    const padX = styleType === 0 ? 2 : Math.max(6, colW * 0.16);

    const floorActivity = rand() < 0.18 ? 0.05 : (0.14 + rand() * 0.34); // Alguns andares corporativos inteiros mais acesos ou apagados!

    for (let col = 0; col < cols; col++) {
      const wx = col * colW + padX;
      const wy = fy + slabH * 0.5;
      const ww = colW - padX * 2;
      const wh = floorH - slabH;

      // Vidro escuro refletivo (roughness ~ 20 = reflete a lua e prédios vizinhos!)
      rctx.fillStyle = 'rgb(20,20,20)';
      rctx.fillRect(wx, wy, ww, wh);
      bctx.fillStyle = 'rgb(90,90,90)'; // Janela recuada no bumpMap!
      bctx.fillRect(wx, wy, ww, wh);

      const isLit = rand() < floorActivity;
      if (isLit) {
        const lCol = realIndoorLights[Math.floor(rand() * realIndoorLights.length)];
        const intensity = 0.45 + rand() * 0.50;

        // Gradiente interno realista (teto do cômodo iluminado + persiana/sombra embaixo!)
        const wg = dctx.createLinearGradient(wx, wy, wx, wy + wh);
        wg.addColorStop(0.0, lCol);
        wg.addColorStop(0.65, lCol);
        wg.addColorStop(1.0, '#2a241c');
        dctx.fillStyle = wg;
        dctx.globalAlpha = intensity;
        dctx.fillRect(wx, wy, ww, wh);
        dctx.globalAlpha = 1.0;

        // Emissive moderado para não estourar no Bloom!
        const eg = ectx.createLinearGradient(wx, wy, wx, wy + wh);
        eg.addColorStop(0.0, lCol);
        eg.addColorStop(0.70, lCol);
        eg.addColorStop(1.0, '#100c08');
        ectx.fillStyle = eg;
        ectx.globalAlpha = intensity * 0.72;
        ectx.fillRect(wx, wy, ww, wh);
        ectx.globalAlpha = 1.0;

        // Divisória/persiana ocasional dentro da sala
        if (rand() < 0.45) {
          dctx.fillStyle = 'rgba(15,18,26,0.55)';
          ectx.fillStyle = '#000000';
          const blindH = wh * (0.25 + rand() * 0.35);
          dctx.fillRect(wx, wy, ww, blindH);
          ectx.fillRect(wx, wy, ww, blindH);
        }
      } else {
        // Janela apagada: reflexo suave azul-escuro de céu noturno no vidro
        const dg = dctx.createLinearGradient(wx, wy, wx, wy + wh);
        dg.addColorStop(0, glassCol);
        dg.addColorStop(1, '#060a12');
        dctx.fillStyle = dg;
        dctx.fillRect(wx, wy, ww, wh);
      }

      // Esquadria metálica fina ao redor do vidro
      dctx.strokeStyle = styleType === 0 ? '#1e2733' : '#12151c';
      dctx.lineWidth = styleType === 0 ? 1.5 : 2;
      dctx.strokeRect(wx, wy, ww, wh);
    }

    // Laje horizontal visível em prédios de concreto/granito
    if (styleType !== 0) {
      dctx.fillStyle = 'rgba(0,0,0,0.32)';
      dctx.fillRect(0, fy, W, 3);
      bctx.fillStyle = 'rgb(215,215,215)';
      bctx.fillRect(0, fy, W, 4);
    }
  }

  // --- Térreo Comercial Realista (Lobby de Hotel, Lojas, Cafés, Vitrines com Profundidade) ---
  const gy = H - groundH;
  dctx.fillStyle = '#12151b';
  dctx.fillRect(0, gy, W, groundH);

  // Colunas verticais de pedra/aço no térreo
  const storeCount = 4;
  const storeW = W / storeCount;
  for (let i = 0; i < storeCount; i++) {
    const sx = i * storeW + 10;
    const sw = storeW - 20;
    const sy = gy + 14;
    const sh = groundH - 18;

    // Vidraça de loja/lobby iluminada de forma natural
    rctx.fillStyle = 'rgb(16,16,16)';
    rctx.fillRect(sx, sy, sw, sh);

    const openStore = rand() > 0.25;
    if (openStore) {
      const storeCol = i % 2 === 0 ? '#ffdfa8' : '#e6f0fa';
      const sg = dctx.createLinearGradient(sx, sy, sx, sy + sh);
      sg.addColorStop(0.0, storeCol);
      sg.addColorStop(0.45, '#7a6850');
      sg.addColorStop(1.0, '#14161c');
      dctx.fillStyle = sg;
      dctx.fillRect(sx, sy, sw, sh);

      const seg = ectx.createLinearGradient(sx, sy, sx, sy + sh);
      seg.addColorStop(0.0, storeCol);
      seg.addColorStop(0.45, '#3b3022');
      seg.addColorStop(1.0, '#000000');
      ectx.fillStyle = seg;
      ectx.fillRect(sx, sy, sw, sh);

      // Divisórias de porta de vidro e prateleiras internas
      dctx.fillStyle = 'rgba(12,15,20,0.65)';
      dctx.fillRect(sx + sw * 0.48, sy, 4, sh);
      dctx.fillRect(sx, sy + sh * 0.62, sw, 4);
    } else {
      dctx.fillStyle = '#090d14';
      dctx.fillRect(sx, sy, sw, sh);
    }
  }

  // Faixa de marquise entre o térreo e os andares
  dctx.fillStyle = '#252b36';
  dctx.fillRect(0, gy, W, 9);
  bctx.fillStyle = 'rgb(240,240,240)';
  bctx.fillRect(0, gy, W, 9);

  const map = new THREE.CanvasTexture(diffC);
  const emissiveMap = new THREE.CanvasTexture(emC);
  const roughnessMap = new THREE.CanvasTexture(roughC);
  const bumpMap = new THREE.CanvasTexture(bumpC);

  map.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  return { map, emissiveMap, roughnessMap, bumpMap };
}

// Outdoors modernos realistas (sem excesso de saturação)
function createBillboardTexture(title, subtitle, colorHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#080c14';
  ctx.fillRect(0, 0, 512, 192);

  const g = ctx.createLinearGradient(0, 0, 512, 192);
  g.addColorStop(0, `${colorHex}33`);
  g.addColorStop(1, 'rgba(0,0,0,0.1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = '#f2f6fc';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 94);

  ctx.fillStyle = colorHex;
  ctx.font = 'bold 22px monospace';
  ctx.fillText(subtitle, 256, 142);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Palmeira orgânica detalhada (tronco segmentado inclinado + 11 folhas em 2 camadas)
function createPalmTreeMesh(trunkMat, leafMat) {
  const tree = new THREE.Group();
  let curY = 0;
  let curX = 0;
  for (let i = 0; i < 6; i++) {
    const rTop = 0.19 - i * 0.02;
    const rBot = 0.22 - i * 0.02;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 1.55, 7), trunkMat);
    seg.position.set(curX, curY + 0.75, 0);
    seg.rotation.z = -0.045 * i;
    tree.add(seg);
    curY += 1.46;
    curX += 0.11 * i;
  }

  const frondGeo = new THREE.ConeGeometry(0.55, 3.8, 5);
  frondGeo.scale(1, 1, 0.12);
  frondGeo.translate(0, 1.9, 0);
  frondGeo.rotateX(Math.PI * 0.64);

  for (let i = 0; i < 8; i++) {
    const frond = new THREE.Mesh(frondGeo, leafMat);
    frond.position.set(curX, curY, 0);
    frond.rotation.y = (i * Math.PI * 2) / 8;
    tree.add(frond);
  }
  for (let i = 0; i < 5; i++) {
    const frond = new THREE.Mesh(frondGeo, leafMat);
    frond.position.set(curX, curY + 0.25, 0);
    frond.scale.set(0.75, 0.75, 0.75);
    frond.rotation.y = (i * Math.PI * 2) / 5 + 0.4;
    frond.rotation.x = -0.25;
    tree.add(frond);
  }
  return tree;
}

export function buildNightCity(scene) {
  const cityGroup = new THREE.Group();
  const colliders = [];
  const glowTex = getGlowTexture();

  // 1. Céu noturno fotorrealista com Lua, nuvens suaves e estrelas
  const skyGeo = new THREE.SphereGeometry(1200, 32, 20);
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 1024;
  skyCanvas.height = 512;
  const sctx = skyCanvas.getContext('2d');
  const sg = sctx.createLinearGradient(0, 0, 0, 512);
  sg.addColorStop(0.00, '#02040a');
  sg.addColorStop(0.36, '#070f22');
  sg.addColorStop(0.50, '#16213c');
  sg.addColorStop(0.56, '#232842');
  sg.addColorStop(0.64, '#111624');
  sg.addColorStop(1.00, '#05070d');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 1024, 512);

  for (let i = 0; i < 520; i++) {
    const sx = Math.random() * 1024;
    const sy = Math.random() * 225;
    const sz = Math.random() < 0.14 ? 2 : 1;
    sctx.fillStyle = `rgba(225,238,255,${0.22 + Math.random() * 0.78})`;
    sctx.fillRect(sx, sy, sz, sz);
  }

  for (let i = 0; i < 28; i++) {
    const cx = Math.random() * 1024;
    const cy = 145 + Math.random() * 95;
    const rx = 60 + Math.random() * 120;
    const ry = 14 + Math.random() * 26;
    const cg = sctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cg.addColorStop(0, 'rgba(65, 85, 130, 0.20)');
    cg.addColorStop(1, 'rgba(20, 30, 55, 0)');
    sctx.fillStyle = cg;
    sctx.beginPath();
    sctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    sctx.fill();
  }

  const moonX = 760, moonY = 126;
  const mg = sctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 64);
  mg.addColorStop(0.0, 'rgba(255,255,255,0.98)');
  mg.addColorStop(0.24, 'rgba(225,240,255,0.85)');
  mg.addColorStop(0.50, 'rgba(130,175,235,0.20)');
  mg.addColorStop(1.0, 'rgba(100,145,220,0)');
  sctx.fillStyle = mg;
  sctx.beginPath();
  sctx.arc(moonX, moonY, 64, 0, Math.PI * 2);
  sctx.fill();

  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  cityGroup.add(new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  ));

  // 2. Asfalto principal molhado PBR
  const wetAsphalt = createWetAsphaltMaps();
  const groundMat = new THREE.MeshStandardMaterial({
    map: wetAsphalt.map,
    roughnessMap: wetAsphalt.roughnessMap,
    roughness: 0.92,
    metalness: 0.34,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1450, 1450), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  cityGroup.add(ground);

  // 3. Avenidas molhadas com pistas e faixas de pedestres
  const { gridLines, roadWidth, sidewalkWidth, mapHalfSize } = CITY_CONFIG;
  const roadLength = mapHalfSize * 2;
  const roadMaps = createWetRoadMaps();

  const nsMap = roadMaps.map.clone();
  const nsRough = roadMaps.roughnessMap.clone();
  nsMap.needsUpdate = nsRough.needsUpdate = true;
  nsMap.repeat.set(1, 20);
  nsRough.repeat.set(1, 20);
  const nsMat = new THREE.MeshStandardMaterial({
    map: nsMap, roughnessMap: nsRough, roughness: 0.92, metalness: 0.36,
  });

  const ewMap = roadMaps.map.clone();
  const ewRough = roadMaps.roughnessMap.clone();
  ewMap.needsUpdate = ewRough.needsUpdate = true;
  ewMap.repeat.set(1, 20);
  ewRough.repeat.set(1, 20);
  const ewMat = new THREE.MeshStandardMaterial({
    map: ewMap, roughnessMap: ewRough, roughness: 0.92, metalness: 0.36,
  });

  for (const gx of gridLines) {
    const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, roadLength), nsMat);
    roadNS.rotation.x = -Math.PI / 2;
    roadNS.position.set(gx, 0.015, 0);
    roadNS.receiveShadow = true;
    cityGroup.add(roadNS);
  }
  for (const gz of gridLines) {
    const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, roadLength), ewMat);
    roadEW.rotation.x = -Math.PI / 2;
    roadEW.rotation.z = Math.PI / 2;
    roadEW.position.set(0, 0.02, gz);
    roadEW.receiveShadow = true;
    cityGroup.add(roadEW);
  }

  // Cruzamentos com faixas de pedestres + Semáforos reais (3 focos)
  const interTex = createIntersectionTexture();
  const interMat = new THREE.MeshStandardMaterial({
    map: interTex, roughness: 0.25, metalness: 0.38,
  });
  const interGeo = new THREE.PlaneGeometry(roadWidth, roadWidth);
  const tlPoleMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, metalness: 0.85, roughness: 0.32 });
  const tlGreenMat = new THREE.MeshStandardMaterial({ color: 0x00ff77, emissive: 0x00ff77, emissiveIntensity: 3.4 });
  const tlRedMat = new THREE.MeshStandardMaterial({ color: 0xff1e2d, emissive: 0xff1e2d, emissiveIntensity: 3.4 });

  for (let ix = 0; ix < gridLines.length; ix++) {
    for (let iz = 0; iz < gridLines.length; iz++) {
      const gx = gridLines[ix];
      const gz = gridLines[iz];
      const inter = new THREE.Mesh(interGeo, interMat);
      inter.rotation.x = -Math.PI / 2;
      inter.position.set(gx, 0.025, gz);
      inter.receiveShadow = true;
      cityGroup.add(inter);

      if (ix > 0 && ix < gridLines.length - 1 && iz > 0 && iz < gridLines.length - 1) {
        const cornerX = gx + roadWidth * 0.5 + 1.4;
        const cornerZ = gz + roadWidth * 0.5 + 1.4;

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.2, 8), tlPoleMat);
        pole.position.set(cornerX, 3.6, cornerZ);
        cityGroup.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 0.14), tlPoleMat);
        arm.position.set(cornerX - 3.4, 7.0, cornerZ);
        cityGroup.add(arm);

        const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.25, 0.32), tlPoleMat);
        box.position.set(cornerX - 5.2, 6.65, cornerZ);
        cityGroup.add(box);

        const isPhaseA = (ix + iz) % 2 === 0;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), isPhaseA ? tlGreenMat : tlRedMat);
        lamp.position.set(cornerX - 5.2, isPhaseA ? 6.25 : 7.0, cornerZ + 0.17);
        cityGroup.add(lamp);
      }
    }
  }

  // 4. Calçadas com textura de concreto PBR + Meio-fio elevado
  const swMaps = createSidewalkMaps();
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: swMaps.map,
    roughnessMap: swMaps.roughnessMap,
    roughness: 0.9,
    metalness: 0.18,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x3b424e, roughness: 0.75, metalness: 0.1 });

  // 5. Materiais Arquitetônicos Fotorrealistas (12 fachadas distintas entre Vidro, Concreto e Granito)
  const buildingMaterials = [];
  for (let i = 0; i < 12; i++) {
    const styleType = i % 3; // 0: Cortina de vidro, 1: Concreto moderno, 2: Torre granito
    const maps = createPhotorealBuildingMaps(i, styleType);
    buildingMaterials.push(new THREE.MeshStandardMaterial({
      map: maps.map,
      roughnessMap: maps.roughnessMap,
      bumpMap: maps.bumpMap,
      bumpScale: 0.25,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: maps.emissiveMap,
      emissiveIntensity: 0.85, // Intensidade natural realista sem lavar texturas!
      roughness: 0.85,
      metalness: styleType === 0 ? 0.82 : 0.35,
    }));
  }

  const concreteTrimMat = new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.65, metalness: 0.28 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 0.75, metalness: 0.2 });
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xff1e2d, emissive: 0xff1e2d, emissiveIntensity: 4.5 });

  const billboardSpecs = [
    { title: 'SKYLINE R34', sub: 'TURBO GARAGE • BAYVIEW', col: '#00c8ff' },
    { title: 'UNDERGROUND', sub: 'CORRIDA NOTURNA • NITRO', col: '#e63098' },
    { title: 'NOS EXTREME', sub: 'POTÊNCIA MÁXIMA', col: '#18dc78' },
    { title: 'DRIFT KING', sub: 'DESAFIO DAS DOCAS', col: '#e88020' },
    { title: 'VICE NIGHTS', sub: 'FM 106.4 • FLOWER IN A HURRICANE', col: '#9e5eff' },
  ];
  const billboardMats = billboardSpecs.map(spec => {
    const t = createBillboardTexture(spec.title, spec.sub, spec.col);
    return new THREE.MeshStandardMaterial({
      map: t,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: t,
      emissiveIntensity: 1.05,
      roughness: 0.25,
    });
  });

  const blockClearance = roadWidth * 0.5 + 1.2;
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let ix = 0; ix < gridLines.length - 1; ix++) {
    for (let iz = 0; iz < gridLines.length - 1; iz++) {
      const minX = gridLines[ix] + blockClearance;
      const maxX = gridLines[ix + 1] - blockClearance;
      const minZ = gridLines[iz] + blockClearance;
      const maxZ = gridLines[iz + 1] - blockClearance;
      const cx = (minX + maxX) * 0.5;
      const cz = (minZ + maxZ) * 0.5;
      const bw = maxX - minX;
      const bd = maxZ - minZ;

      // Calçada elevada com meio-fio visível
      const sw = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.24, bd), sidewalkMat);
      sw.position.set(cx, 0.12, cz);
      sw.receiveShadow = true;
      cityGroup.add(sw);

      // Meio-fio (guia de pedra clara ao redor do quarteirão)
      const curb = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.3, 0.20, bd + 0.3), curbMat);
      curb.position.set(cx, 0.10, cz);
      cityGroup.add(curb);

      // --- Quarteirão Central: Oficina/Garagem Realista Skyline Underground ---
      const isCenterBlock = Math.abs(cx) < 10 && Math.abs(cz) < 10;
      if (isCenterBlock) {
        const gW = 44, gH = 12.5, gD = 30;
        const gx = cx;
        const gz = cz - 26;

        const garageWallMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.55, metalness: 0.45 });
        const steelMat = new THREE.MeshStandardMaterial({ color: 0x2f3846, roughness: 0.35, metalness: 0.85 });

        const garageBuilding = new THREE.Mesh(new THREE.BoxGeometry(gW, gH, gD), garageWallMat);
        garageBuilding.position.set(gx, gH * 0.5 + 0.24, gz);
        cityGroup.add(garageBuilding);

        // Telhado metálico com beiral / marquise frontal
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(gW + 2.4, 0.7, 5.5), steelMat);
        canopy.position.set(gx, 6.2, gz + gD * 0.5 + 2.2);
        cityGroup.add(canopy);

        // 2 Baias / Portões de oficina (uma com textura de interior de oficina iluminado e outra fechada metálica!)
        const bayCanvas = document.createElement('canvas');
        bayCanvas.width = 256;
        bayCanvas.height = 160;
        const bctx = bayCanvas.getContext('2d');
        const bg = bctx.createLinearGradient(0, 0, 0, 160);
        bg.addColorStop(0, '#10141c');
        bg.addColorStop(0.55, '#1e222b');
        bg.addColorStop(1, '#2a2e38');
        bctx.fillStyle = bg;
        bctx.fillRect(0, 0, 256, 160);
        // Tubos fluorescentes no teto da oficina
        bctx.fillStyle = '#e8f6ff';
        bctx.fillRect(36, 14, 72, 6);
        bctx.fillRect(148, 14, 72, 6);
        // Colunas do elevador automotivo e bancada de ferramentas vermelha
        bctx.fillStyle = '#0c1018';
        bctx.fillRect(54, 42, 12, 110);
        bctx.fillRect(188, 42, 12, 110);
        bctx.fillStyle = '#991b22';
        bctx.fillRect(16, 108, 34, 44);
        bctx.fillStyle = '#d4a017';
        bctx.fillRect(0, 148, 256, 6);
        const bayTex = new THREE.CanvasTexture(bayCanvas);
        bayTex.colorSpace = THREE.SRGBColorSpace;

        for (const [bxOff, isOpen] of [[-10, true], [10, false]]) {
          const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(9.2, 5.2, 0.5), steelMat);
          doorFrame.position.set(gx + bxOff, 2.8, gz + gD * 0.5 + 0.05);
          cityGroup.add(doorFrame);

          const bayMat = isOpen
            ? new THREE.MeshStandardMaterial({ map: bayTex, emissive: 0xffffff, emissiveMap: bayTex, emissiveIntensity: 0.65, roughness: 0.45 })
            : new THREE.MeshStandardMaterial({ color: 0x181e28, roughness: 0.5, metalness: 0.6 });
          const bay = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.6, 0.55), bayMat);
          bay.position.set(gx + bxOff, 2.6, gz + gD * 0.5 + 0.1);
          cityGroup.add(bay);
        }

        // Letreiro realista da Garagem na marquise (limpo e nítido, sem estourar no Bloom!)
        const signTex = createBillboardTexture('SKYLINE GARAGE', 'TUNING & PERFORMANCE • [G]', '#00e68a');
        const signMat = new THREE.MeshStandardMaterial({
          map: signTex,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: signTex,
          emissiveIntensity: 0.95,
          roughness: 0.25,
        });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(20, 4.6), signMat);
        sign.position.set(gx, 9.4, gz + gD * 0.5 + 0.2);
        cityGroup.add(sign);

        colliders.push({
          minX: gx - gW * 0.5, maxX: gx + gW * 0.5,
          minZ: gz - gD * 0.5, maxZ: gz + gD * 0.5,
          type: 'building',
        });
        continue;
      }

      // --- Prédios Realistas (2x2 por quarteirão, com Pódios, Torres Escalonadas, Torres Octogonais e Rooftop HVAC!) ---
      const inset = sidewalkWidth + 1.8;
      const innerW = bw - inset * 2;
      const innerD = bd - inset * 2;
      const subW = innerW / 2;
      const subD = innerD / 2;

      for (let sx = 0; sx < 2; sx++) {
        for (let sz = 0; sz < 2; sz++) {
          const px = (minX + inset) + (sx + 0.5) * subW;
          const pz = (minZ + inset) + (sz + 0.5) * subD;

          const distFromCenter = Math.hypot(px, pz);
          const heightFactor = Math.max(0.42, 1.50 - distFromCenter / 470);
          const bH = (22 + rand() * 68) * heightFactor;
          const bW = subW * (0.78 + rand() * 0.14);
          const bD = subD * (0.78 + rand() * 0.14);

          const bMat = buildingMaterials[Math.floor(rand() * buildingMaterials.length)];
          const archStyle = rand();

          // Pódio comercial no térreo (dá base arquitetônica real ao prédio!)
          const podiumH = 6.2;
          const podium = new THREE.Mesh(
            new THREE.BoxGeometry(bW + 1.4, podiumH, bD + 1.4),
            [bMat, bMat, roofMat, roofMat, bMat, bMat]
          );
          podium.position.set(px, podiumH * 0.5 + 0.24, pz);
          cityGroup.add(podium);

          // Cornija / Marquise sobre o pódio
          const cornice = new THREE.Mesh(new THREE.BoxGeometry(bW + 2.0, 0.55, bD + 2.0), concreteTrimMat);
          cornice.position.set(px, podiumH + 0.4, pz);
          cityGroup.add(cornice);

          if (archStyle < 0.22 && bH > 40) {
            // Torre Corporativa Octogonal/Chanfrada de Vidro!
            const towerR = Math.min(bW, bD) * 0.50;
            const tower = new THREE.Mesh(
              new THREE.CylinderGeometry(towerR * 0.94, towerR, bH - podiumH, 8),
              [bMat, roofMat, roofMat]
            );
            tower.position.set(px, podiumH + (bH - podiumH) * 0.5 + 0.24, pz);
            tower.rotation.y = Math.PI / 8;
            cityGroup.add(tower);

            // Coroa iluminada sutil no topo
            const crown = new THREE.Mesh(
              new THREE.CylinderGeometry(towerR * 0.85, towerR * 0.94, 2.2, 8),
              concreteTrimMat
            );
            crown.position.set(px, bH + 1.1, pz);
            crown.rotation.y = Math.PI / 8;
            cityGroup.add(crown);
          } else {
            // Torre Principal + Pilares de Canto 3D + Lajes de Recuo
            const tower = new THREE.Mesh(
              new THREE.BoxGeometry(bW, bH - podiumH, bD),
              [bMat, bMat, roofMat, roofMat, bMat, bMat]
            );
            tower.position.set(px, podiumH + (bH - podiumH) * 0.5 + 0.24, pz);
            cityGroup.add(tower);

            // Pilares estruturais 3D nos 4 cantos (dão sombra e volume real à fachada!)
            for (const cxS of [-1, 1]) {
              for (const czS of [-1, 1]) {
                const col = new THREE.Mesh(
                  new THREE.BoxGeometry(1.1, bH - podiumH, 1.1),
                  concreteTrimMat
                );
                col.position.set(
                  px + cxS * (bW * 0.5 - 0.3),
                  podiumH + (bH - podiumH) * 0.5 + 0.24,
                  pz + czS * (bD * 0.5 - 0.3)
                );
                cityGroup.add(col);
              }
            }

            // Setback (coroa escalonada nos prédios altos)
            if (bH > 40) {
              const topH = 9 + rand() * 14;
              const topMesh = new THREE.Mesh(
                new THREE.BoxGeometry(bW * 0.68, topH, bD * 0.68),
                [bMat, bMat, roofMat, roofMat, bMat, bMat]
              );
              topMesh.position.set(px, bH + topH * 0.5 + 0.24, pz);
              cityGroup.add(topMesh);

              // Equipamento HVAC / Torre de resfriamento + Antena com luz vermelha de aviação
              const hvac = new THREE.Mesh(new THREE.BoxGeometry(bW * 0.26, 2.2, bD * 0.26), concreteTrimMat);
              hvac.position.set(px - bW * 0.12, bH + topH + 1.2, pz);
              cityGroup.add(hvac);

              if (bH > 58) {
                const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.22, 13, 6), concreteTrimMat);
                mast.position.set(px, bH + topH + 6.5, pz);
                cityGroup.add(mast);

                const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), beaconMat);
                beacon.position.set(px, bH + topH + 13.2, pz);
                cityGroup.add(beacon);
              }
            } else {
              // Caixas HVAC no topo dos prédios médios
              const hvac = new THREE.Mesh(new THREE.BoxGeometry(bW * 0.28, 2.0, bD * 0.24), concreteTrimMat);
              hvac.position.set(px, bH + 1.1, pz);
              cityGroup.add(hvac);
            }
          }

          // Outdoors modernos no pódio voltados para a avenida
          if (rand() < 0.18) {
            const bbMat = billboardMats[Math.floor(rand() * billboardMats.length)];
            const bb = new THREE.Mesh(new THREE.PlaneGeometry(16, 6.0), bbMat);
            const faceSide = sz === 0 ? -1 : 1;
            bb.position.set(px, 11.5, pz + faceSide * (bD * 0.5 + 0.85));
            if (faceSide < 0) bb.rotation.y = Math.PI;
            cityGroup.add(bb);
          }

          colliders.push({
            minX: px - (bW + 1.4) * 0.5, maxX: px + (bW + 1.4) * 0.5,
            minZ: pz - (bD + 1.4) * 0.5, maxZ: pz + (bD + 1.4) * 0.5,
            type: 'building',
          });
        }
      }
    }
  }

  // 6. Postes urbanos modernos com poças de luz reais no asfalto + Palmeiras tropicais
  const polePositions = [];
  const palmPositions = [];
  for (const gx of gridLines) {
    for (let z = -mapHalfSize + 30; z <= mapHalfSize - 30; z += 48) {
      const nearCross = gridLines.some(gz => Math.abs(z - gz) < roadWidth * 0.78);
      if (nearCross) continue;
      polePositions.push({ x: gx - roadWidth * 0.5 - 1.3, z, side: 1 });
      polePositions.push({ x: gx + roadWidth * 0.5 + 1.3, z, side: -1 });

      if (Math.abs(gx) <= 225 && Math.abs(z) % 96 < 48) {
        palmPositions.push({ x: gx - roadWidth * 0.5 - 3.6, z: z + 22, rot: z * 0.1 });
        palmPositions.push({ x: gx + roadWidth * 0.5 + 3.6, z: z - 22, rot: -z * 0.1 });
      }
    }
  }

  const poleGeo = new THREE.CylinderGeometry(0.10, 0.16, 9.6, 8);
  const armGeo = new THREE.BoxGeometry(2.5, 0.12, 0.14);
  const lampGeo = new THREE.BoxGeometry(0.85, 0.14, 0.36);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x222832, metalness: 0.85, roughness: 0.3 });
  const warmLampMat = new THREE.MeshStandardMaterial({ color: 0xffdca8, emissive: 0xffaa55, emissiveIntensity: 3.8 });
  const coolLampMat = new THREE.MeshStandardMaterial({ color: 0xd8f4ff, emissive: 0x88ddff, emissiveIntensity: 3.8 });

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, polePositions.length);
  const armInst = new THREE.InstancedMesh(armGeo, poleMat, polePositions.length);
  const warmInst = new THREE.InstancedMesh(lampGeo, warmLampMat, polePositions.length);
  const coolInst = new THREE.InstancedMesh(lampGeo, coolLampMat, polePositions.length);

  // Poças de luz projetadas no asfalto sob os postes (aumenta demais o realismo noturno!)
  const poolGeo = new THREE.PlaneGeometry(13, 13);
  poolGeo.rotateX(-Math.PI / 2);
  const warmPoolMat = new THREE.MeshBasicMaterial({
    map: glowTex, color: 0xffaa55, transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const coolPoolMat = new THREE.MeshBasicMaterial({
    map: glowTex, color: 0x77ccff, transparent: true, opacity: 0.14,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });

  const dummy = new THREE.Object3D();
  const warmGlowMat = new THREE.SpriteMaterial({
    map: glowTex, color: 0xffc078, transparent: true, opacity: 0.45,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const coolGlowMat = new THREE.SpriteMaterial({
    map: glowTex, color: 0x88ddff, transparent: true, opacity: 0.42,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });

  let wIdx = 0, cIdx = 0;
  polePositions.forEach((p, idx) => {
    dummy.position.set(p.x, 4.8, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x + p.side * 1.15, 9.5, p.z);
    dummy.updateMatrix();
    armInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x + p.side * 2.1, 9.38, p.z);
    dummy.updateMatrix();
    const isCool = Math.abs(p.x) < 160;
    if (isCool) coolInst.setMatrixAt(cIdx++, dummy.matrix);
    else warmInst.setMatrixAt(wIdx++, dummy.matrix);

    const sp = new THREE.Sprite(isCool ? coolGlowMat : warmGlowMat);
    sp.position.set(p.x + p.side * 2.1, 9.3, p.z);
    sp.scale.set(4.2, 4.2, 1);
    cityGroup.add(sp);

    const pool = new THREE.Mesh(poolGeo, isCool ? coolPoolMat : warmPoolMat);
    pool.position.set(p.x + p.side * 2.8, 0.028, p.z);
    cityGroup.add(pool);
  });
  warmInst.count = wIdx;
  coolInst.count = cIdx;
  poleInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  warmInst.instanceMatrix.needsUpdate = true;
  coolInst.instanceMatrix.needsUpdate = true;
  cityGroup.add(poleInst, armInst, warmInst, coolInst);

  // Palmeiras
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x163c27, roughness: 0.62, metalness: 0.1 });
  for (const pp of palmPositions) {
    const palm = createPalmTreeMesh(trunkMat, leafMat);
    palm.position.set(pp.x, 0.24, pp.z);
    palm.rotation.y = pp.rot;
    cityGroup.add(palm);
  }

  // 7. Skyline Distante (Arranha-céus no horizonte fora do mapa para sensação de metrópole infinita!)
  const distantMat = new THREE.MeshStandardMaterial({
    map: buildingMaterials[0].map,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: buildingMaterials[0].emissiveMap,
    emissiveIntensity: 0.55,
    roughness: 0.5,
  });
  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * Math.PI * 2;
    const dist = 540 + (i % 3) * 85;
    const dx = Math.cos(ang) * dist;
    const dz = Math.sin(ang) * dist;
    const dw = 36 + (i % 4) * 14;
    const dh = 65 + (i % 5) * 32;
    const dm = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, dw), distantMat);
    dm.position.set(dx, dh * 0.5, dz);
    dm.rotation.y = ang;
    cityGroup.add(dm);
  }

  // 8. Guard-rails metálicos rodoviários ao redor do anel viário
  const wallH = 2.6;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.45, metalness: 0.7 });
  const reflectorMat = new THREE.MeshStandardMaterial({ color: 0xffaa33, emissive: 0xff9911, emissiveIntensity: 2.2 });
  const wallLen = mapHalfSize * 2 + 8;

  for (const wl of [
    { x: 0, z: -mapHalfSize, w: wallLen, d: 3.5 },
    { x: 0, z:  mapHalfSize, w: wallLen, d: 3.5 },
    { x: -mapHalfSize, z: 0, w: 3.5, d: wallLen },
    { x:  mapHalfSize, z: 0, w: 3.5, d: wallLen },
  ]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(wl.w, wallH, wl.d), wallMat);
    m.position.set(wl.x, wallH * 0.5, wl.z);
    cityGroup.add(m);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(wl.w, 0.14, wl.d + 0.15), reflectorMat);
    rail.position.set(wl.x, wallH * 0.75, wl.z);
    cityGroup.add(rail);
  }

  // 9. Marcador da Garagem no mundo aberto
  const garageSpotPos = new THREE.Vector3(0, 0, 12);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x00ff88, emissive: 0x00ff88, emissiveIntensity: 2.2,
    side: THREE.DoubleSide, transparent: true, opacity: 0.85,
  });
  const garageRing = new THREE.Mesh(new THREE.RingGeometry(4.5, 5.4, 32), ringMat);
  garageRing.rotation.x = -Math.PI / 2;
  garageRing.position.set(garageSpotPos.x, 0.08, garageSpotPos.z);
  cityGroup.add(garageRing);

  const garagePillar = new THREE.Mesh(
    new THREE.CylinderGeometry(4.6, 4.6, 6.5, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x00ff88, transparent: true, opacity: 0.05,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  garagePillar.position.set(garageSpotPos.x, 3.25, garageSpotPos.z);
  cityGroup.add(garagePillar);

  scene.add(cityGroup);

  return {
    cityGroup,
    colliders,
    garageSpotPos,
    garageRing,
    garagePillar,
    update(time) {
      ringMat.opacity = 0.65 + Math.sin(time * 3.5) * 0.25;
      garageRing.rotation.z = time * 0.9;
      const blink = Math.sin(time * 3.6) > 0.25;
      beaconMat.emissiveIntensity = blink ? 5.2 : 0.15;
    },
  };
}
