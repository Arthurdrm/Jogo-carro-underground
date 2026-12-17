import * as THREE from '../vendor/three/three.module.min.js';
import { getCarById, getNeonDef } from './cars-data.js';

// Cache de texturas compartilhadas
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
  ctx.save();
  ctx.scale(1, 2);
  const g = ctx.createRadialGradient(128, 128, 30, 128, 128, 122);
  g.addColorStop(0.0, 'rgba(0,0,0,0.92)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.84, 'rgba(0,0,0,0.22)');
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
  const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 122);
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
  g.addColorStop(0.0, 'rgba(225,244,255,0.64)');
  g.addColorStop(0.45, 'rgba(180,224,255,0.20)');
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

let carbonTexCache = null;
function getCarbonTexture() {
  if (carbonTexCache) return carbonTexCache;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1f2530' : '#101319';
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

let meshGrilleTexCache = null;
function getMeshGrilleTexture() {
  if (meshGrilleTexCache) return meshGrilleTexCache;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, 128, 64);
  // Aletas horizontais finas do intercooler de alta performance!
  ctx.fillStyle = '#9aa6b8';
  for (let y = 4; y < 64; y += 6) {
    ctx.fillRect(0, y, 128, 2);
  }
  ctx.fillStyle = 'rgba(180,200,225,0.45)';
  for (let x = 8; x < 128; x += 14) {
    ctx.fillRect(x, 0, 2, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  meshGrilleTexCache = tex;
  return tex;
}

/**
 * Gera a textura UV 1024x1024 da carroceria 3D curva inteira:
 *  - Eixo U (X da imagem): 0.0 (ponta dianteira) -> 1.0 (ponta traseira)
 *  - Eixo V (Y da imagem, invertido no canvas):
 *      v = 0.00..0.38 -> Lateral esquerda (-X) de baixo até o ombro
 *      v = 0.38..0.62 -> Superfície superior (capô -> para-brisa -> porta-malas)
 *      v = 0.62..1.00 -> Lateral direita (+X) do ombro até embaixo
 * Desenha vincos de porta, capô, porta-malas, maçanetas, bocal de combustível,
 * sombreamento metálico e o Livery exato de cada carro (inclusive Skyline R34 do Brian)!
 */
function createCarBodyAtlasTexture(carDef, paintHex, liveryStyle) {
  const W = 1024;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Base da pintura automotiva
  ctx.fillStyle = paintHex;
  ctx.fillRect(0, 0, W, H);

  // Sutil variação de brilho metálico ao longo da curva da lataria
  const latGradTop = ctx.createLinearGradient(0, 0, 0, H * 0.38);
  latGradTop.addColorStop(0.0, 'rgba(0,0,0,0.22)');
  latGradTop.addColorStop(0.6, 'rgba(255,255,255,0.06)');
  latGradTop.addColorStop(1.0, 'rgba(255,255,255,0.14)');
  ctx.fillStyle = latGradTop;
  ctx.fillRect(0, 0, W, H * 0.38);

  const latGradBot = ctx.createLinearGradient(0, H * 0.62, 0, H);
  latGradBot.addColorStop(0.0, 'rgba(255,255,255,0.14)');
  latGradBot.addColorStop(0.4, 'rgba(255,255,255,0.06)');
  latGradBot.addColorStop(1.0, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = latGradBot;
  ctx.fillRect(0, H * 0.62, W, H * 0.38);

  // Helper para desenhar nas duas laterais simetricamente (yFrac: 0 = saia inferior, 1 = ombro superior)
  const drawOnBothSides = (drawFn) => {
    // Lado A (topo da imagem: v=0.04..0.36, onde y=0.36 é ombro e y=0.04 é saia)
    ctx.save();
    drawFn(yFrac => (0.04 + yFrac * 0.32) * H, false);
    ctx.restore();

    // Lado B (fundo da imagem: v=0.64..0.96, onde y=0.64 é ombro e y=0.96 é saia)
    ctx.save();
    drawFn(yFrac => (0.96 - yFrac * 0.32) * H, true);
    ctx.restore();
  };

  // --- 1. Vinis / Livery do Filme (Aplicado perfeitamente sobre a superfície 3D curva!) ---
  if (liveryStyle === 'signature') {
    if (carDef.bodyType === 'skyline') {
      // Livery icônico do Nissan Skyline GT-R R34 do Brian O'Conner (2 Fast 2 Furious)
      // Duas faixas duplas azul-royal percorrendo capô e porta-malas no topo (y = 0.38..0.62, centro = 0.50)
      ctx.fillStyle = '#0050f0';
      ctx.fillRect(28, H * 0.456, 330, H * 0.034);
      ctx.fillRect(28, H * 0.510, 330, H * 0.034);
      ctx.fillRect(830, H * 0.456, 165, H * 0.034);
      ctx.fillRect(830, H * 0.510, 165, H * 0.034);

      // Filete elétrico ciano nas bordas das faixas do capô
      ctx.fillStyle = '#18d4ff';
      ctx.fillRect(28, H * 0.450, 330, 3);
      ctx.fillRect(28, H * 0.547, 330, 3);

      // Faixas laterais do Brian: duas faixas na porta dianteira subindo em degrau na porta/traseira!
      drawOnBothSides((yFn) => {
        ctx.fillStyle = '#0050f0';
        // Faixa inferior contínua
        ctx.beginPath();
        ctx.moveTo(48, yFn(0.28));
        ctx.lineTo(965, yFn(0.28));
        ctx.lineTo(965, yFn(0.14));
        ctx.lineTo(48, yFn(0.14));
        ctx.closePath();
        ctx.fill();

        // Faixa superior com degrau subindo na porta para o ombro traseiro
        ctx.beginPath();
        ctx.moveTo(48, yFn(0.46));
        ctx.lineTo(385, yFn(0.46));
        ctx.lineTo(475, yFn(0.74));
        ctx.lineTo(965, yFn(0.74));
        ctx.lineTo(965, yFn(0.56));
        ctx.lineTo(492, yFn(0.56));
        ctx.lineTo(405, yFn(0.32));
        ctx.lineTo(48, yFn(0.32));
        ctx.closePath();
        ctx.fill();

        // Detalhes tipo "pente/quadrados" atrás da caixa de roda dianteira
        ctx.fillStyle = '#0042d4';
        for (let i = 0; i < 6; i++) {
          const bx = 265 + i * 24;
          const by = yFn(i % 2 === 0 ? 0.66 : 0.52);
          const bh = Math.abs(yFn(0.66) - yFn(0.46));
          ctx.fillRect(bx, Math.min(by, yFn(0.46)), 14, bh);
        }

        // Linha ciano de contorno
        ctx.fillStyle = '#14d4ff';
        ctx.fillRect(48, Math.min(yFn(0.11), yFn(0.13)), 917, 4);
      });
    } else if (carDef.bodyType === 'supra') {
      drawOnBothSides((yFn) => {
        ctx.fillStyle = '#20e855';
        ctx.beginPath();
        ctx.moveTo(220, yFn(0.24));
        ctx.lineTo(460, yFn(0.84));
        ctx.lineTo(620, yFn(0.68));
        ctx.lineTo(520, yFn(0.42));
        ctx.lineTo(840, yFn(0.86));
        ctx.lineTo(920, yFn(0.52));
        ctx.lineTo(680, yFn(0.20));
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.stroke();
      });
    } else if (carDef.bodyType === 'eclipse') {
      ctx.fillStyle = '#10141d';
      ctx.fillRect(50, H * 0.44, 300, H * 0.12);
      drawOnBothSides((yFn) => {
        ctx.fillStyle = '#0066ff';
        ctx.beginPath();
        ctx.moveTo(120, yFn(0.16));
        ctx.lineTo(410, yFn(0.88));
        ctx.lineTo(580, yFn(0.88));
        ctx.lineTo(310, yFn(0.16));
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#dce8f6';
        ctx.beginPath();
        ctx.moveTo(390, yFn(0.16));
        ctx.lineTo(640, yFn(0.82));
        ctx.lineTo(720, yFn(0.82));
        ctx.lineTo(480, yFn(0.16));
        ctx.closePath();
        ctx.fill();
      });
    } else if (carDef.bodyType === 'rx7') {
      drawOnBothSides((yFn) => {
        ctx.fillStyle = '#13161e';
        ctx.beginPath();
        ctx.moveTo(180, yFn(0.22));
        ctx.lineTo(520, yFn(0.80));
        ctx.lineTo(900, yFn(0.62));
        ctx.lineTo(840, yFn(0.28));
        ctx.lineTo(500, yFn(0.46));
        ctx.lineTo(250, yFn(0.12));
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#dbe4f0';
        ctx.lineWidth = 5;
        ctx.stroke();
      });
    } else if (carDef.bodyType === 's2000') {
      drawOnBothSides((yFn) => {
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(220 + i * 165, yFn(0.18));
          ctx.lineTo(320 + i * 165, yFn(0.86));
          ctx.lineTo(375 + i * 165, yFn(0.86));
          ctx.lineTo(280 + i * 165, yFn(0.18));
          ctx.closePath();
          ctx.fill();
        }
      });
    } else if (carDef.bodyType === 'charger') {
      // Faixas R/T discretas na traseira do Charger 1970
      drawOnBothSides((yFn) => {
        ctx.fillStyle = '#d4dce6';
        const y0 = Math.min(yFn(0.15), yFn(0.90));
        const y1 = Math.max(yFn(0.15), yFn(0.90));
        ctx.fillRect(805, y0, 20, y1 - y0);
        ctx.fillRect(834, y0, 10, y1 - y0);
      });
    }
  } else if (liveryStyle === 'racing') {
    const acc = carDef.defaults.accent || '#00aaff';
    ctx.fillStyle = acc;
    ctx.fillRect(28, H * 0.456, 965, H * 0.036);
    ctx.fillRect(28, H * 0.508, 965, H * 0.036);
  } else if (liveryStyle === 'tribal') {
    drawOnBothSides((yFn) => {
      ctx.fillStyle = '#0e121a';
      ctx.beginPath();
      ctx.moveTo(110, yFn(0.22));
      ctx.lineTo(390, yFn(0.78));
      ctx.lineTo(520, yFn(0.48));
      ctx.lineTo(750, yFn(0.84));
      ctx.lineTo(930, yFn(0.44));
      ctx.lineTo(690, yFn(0.28));
      ctx.lineTo(480, yFn(0.40));
      ctx.lineTo(240, yFn(0.14));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = carDef.defaults.accent || '#00e6ff';
      ctx.lineWidth = 5;
      ctx.stroke();
    });
  }

  // --- 2. Linhas de Painéis (Panel Gaps), Capô, Portas, Maçanetas e Detalhes Reais ---
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.lineWidth = 3;

  // Recorte do capô no topo
  ctx.beginPath();
  ctx.moveTo(65, H * 0.405);
  ctx.lineTo(335, H * 0.395);
  ctx.lineTo(335, H * 0.605);
  ctx.lineTo(65, H * 0.595);
  ctx.stroke();

  // Recorte do porta-malas
  ctx.beginPath();
  ctx.moveTo(815, H * 0.405);
  ctx.lineTo(960, H * 0.405);
  ctx.lineTo(960, H * 0.595);
  ctx.lineTo(815, H * 0.595);
  ctx.stroke();

  // Recortes das portas, para-choques, maçanetas e bocal de combustível nas duas laterais!
  drawOnBothSides((yFn, isRight) => {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.46)';
    ctx.lineWidth = 3;

    // Linha do para-choque dianteiro
    ctx.beginPath();
    ctx.moveTo(155, yFn(0.05));
    ctx.lineTo(145, yFn(0.78));
    ctx.stroke();

    // Linha do para-choque traseiro
    ctx.beginPath();
    ctx.moveTo(885, yFn(0.05));
    ctx.lineTo(895, yFn(0.78));
    ctx.stroke();

    // Porta (coluna dianteira -> coluna traseira)
    ctx.beginPath();
    ctx.moveTo(335, yFn(0.10));
    ctx.lineTo(335, yFn(0.88));
    ctx.moveTo(675, yFn(0.10));
    ctx.lineTo(675, yFn(0.88));
    ctx.moveTo(335, yFn(0.12));
    ctx.lineTo(675, yFn(0.12));
    ctx.stroke();

    // Maçaneta da porta embutida
    ctx.fillStyle = 'rgba(10,14,22,0.72)';
    const mhY = Math.min(yFn(0.76), yFn(0.71));
    ctx.fillRect(605, mhY, 36, Math.abs(yFn(0.76) - yFn(0.71)) + 4);

    // Pisca lateral âmbar no para-lama dianteiro
    ctx.fillStyle = '#ff9900';
    ctx.fillRect(285, Math.min(yFn(0.55), yFn(0.50)), 18, 8);

    // Bocal do tanque (só de um lado)
    if (isRight) {
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(775, Math.min(yFn(0.80), yFn(0.70)), 30, 26);
    }
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Função suave auxiliar
function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Gera a Carroceria 3D Lofted Contínua com:
 *  - Caimento real do capô (hood drop) e nariz aerodinâmico
 *  - Para-lamas dianteiro e traseiro alargados com recorte de caixa de roda
 *  - Vincos laterais (beltline) e abaulamento do capô (power bulge)
 *  - Coordenadas UV contínuas (0..1 ao longo do carro e volta transversal)
 */
function buildLoftedChassisGeometry(carDef) {
  const { length: L, width: W } = carDef.dimensions;
  const halfL = L * 0.5;
  const halfW = W * 0.5;
  const bt = carDef.bodyType;

  const frontWheelZ = -L * 0.31;
  const rearWheelZ = L * 0.31;

  // Estações longitudinais ao longo de Z (mais densas nas pontas e caixas de roda para curvas limpas)
  const zStations = [
    -halfL,
    -halfL + 0.06,
    -halfL + 0.20,
    -halfL + 0.45,
    frontWheelZ - 0.36,
    frontWheelZ,
    frontWheelZ + 0.36,
    -halfL * 0.18,
    0.0,
    halfL * 0.25,
    rearWheelZ - 0.36,
    rearWheelZ,
    rearWheelZ + 0.36,
    halfL - 0.38,
    halfL - 0.14,
    halfL - 0.04,
    halfL,
  ];

  // 13 pontos no perfil transversal (esquerda baixa -> topo -> direita baixa -> fundo)
  const M = 15;
  const N = zStations.length;

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < N; i++) {
    const z = zStations[i];
    const u = (z + halfL) / L; // 0 na frente, 1 atrás

    // Estreitamento sutil e realista nas pontas dianteira e traseira (sem afundar demais os cantos do R34)
    const frontTaper = 1 - Math.pow(Math.max(0, (-halfL + 0.28 - z) / 0.28), 2) * 0.09;
    const rearTaper = 1 - Math.pow(Math.max(0, (z - (halfL - 0.22)) / 0.22), 2) * 0.06;
    const endTipScale = (i === 0 || i === N - 1) ? 0.92 : 1.0;

    // Alargamento musculoso (fender flare) sobre as rodas
    const fDist = Math.abs(z - frontWheelZ);
    const rDist = Math.abs(z - rearWheelZ);
    const fFlare = fDist < 0.45 ? Math.cos((fDist / 0.45) * Math.PI * 0.5) * 0.042 : 0;
    const rFlare = rDist < 0.47 ? Math.cos((rDist / 0.47) * Math.PI * 0.5) * 0.052 : 0;

    const wScale = frontTaper * rearTaper * endTipScale + fFlare + rFlare;
    const wMax = halfW * wScale;

    // Recorte suave de caixa de roda na saia lateral inferior (mantido estritamente abaixo do ombro!)
    let wheelCut = 0;
    if (fDist < 0.37) wheelCut = Math.max(wheelCut, Math.sqrt(Math.max(0, 1 - Math.pow(fDist / 0.37, 2))) * 0.24);
    if (rDist < 0.38) wheelCut = Math.max(wheelCut, Math.sqrt(Math.max(0, 1 - Math.pow(rDist / 0.38, 2))) * 0.25);

    // Perfil de altura (Y) do carro ao longo de Z
    let beltY = 0.84;
    let centerY = 0.88;
    let noseDrop = 0;

    if (bt === 'charger') {
      noseDrop = smoothstep(-halfL + 0.45, -halfL, z) * 0.06;
      beltY = 0.85 - noseDrop + smoothstep(0.0, halfL * 0.7, z) * 0.04;
      centerY = beltY + 0.045;
    } else if (bt === 'supra' || bt === 'rx7' || bt === 's2000') {
      noseDrop = smoothstep(-halfL * 0.26, -halfL, z) * 0.19;
      const rearKick = smoothstep(halfL * 0.3, halfL - 0.15, z) * 0.06;
      beltY = 0.82 - noseDrop + rearKick;
      centerY = beltY + 0.055;
    } else {
      // Skyline R34 & Eclipse: capô firme cobrindo todo o para-lama dianteiro, caindo só no bico até a grade!
      noseDrop = smoothstep(-halfL * 0.30, -halfL, z) * 0.16;
      const rearRise = smoothstep(-halfL * 0.10, halfL * 0.85, z) * 0.06;
      beltY = 0.83 - noseDrop + rearRise;
      centerY = beltY + 0.048;
    }

    // Fechamento vertical das pontas extremas (para-choques bem proporcionados)
    let botY = 0.22;
    let tipPinch = 0;
    if (i === 0) { botY = 0.30; tipPinch = 0.06; }
    else if (i === N - 1) { botY = 0.32; tipPinch = 0.05; }
    else if (i === 1) { botY = 0.23; }
    else if (i === N - 2) { botY = 0.25; }

    const sideBotY = botY + wheelCut;
    const midY = Math.max(sideBotY + 0.04, botY + (beltY - botY) * 0.48);
    const shoulderY = beltY - tipPinch * 0.5;
    const deckEdgeY = beltY + 0.015 - tipPinch;
    const hoodTopY = centerY - tipPinch;

    // 15 pontos contornando a seção transversal (-X -> Topo -> +X -> Fundo -> volta)
    // v-coordinates mapeadas conforme createCarBodyAtlasTexture:
    //   0.04..0.36 = lateral esquerda (-X)
    //   0.38..0.62 = topo
    //   0.64..0.96 = lateral direita (+X)
    const section = [
      { x: 0,              y: botY + 0.02, v: 0.01 }, // 0: fundo centro
      { x: -wMax * 0.86,   y: botY + 0.02, v: 0.03 }, // 1: fundo esq
      { x: -wMax * 0.94,   y: sideBotY,    v: 0.05 }, // 2: saia esq
      { x: -wMax * 1.00,   y: midY,        v: 0.20 }, // 3: flanco esq (mais largo)
      { x: -wMax * 0.97,   y: shoulderY,   v: 0.35 }, // 4: ombro esq
      { x: -wMax * 0.82,   y: deckEdgeY,   v: 0.38 }, // 5: borda capô esq
      { x: -wMax * 0.36,   y: hoodTopY - 0.006, v: 0.44 }, // 6: vinco capô esq
      { x: 0,              y: hoodTopY,    v: 0.50 }, // 7: centro capô / porta-malas
      { x: wMax * 0.36,    y: hoodTopY - 0.006, v: 0.56 }, // 8: vinco capô dir
      { x: wMax * 0.82,    y: deckEdgeY,   v: 0.62 }, // 9: borda capô dir
      { x: wMax * 0.97,    y: shoulderY,   v: 0.65 }, // 10: ombro dir
      { x: wMax * 1.00,    y: midY,        v: 0.80 }, // 11: flanco dir
      { x: wMax * 0.94,    y: sideBotY,    v: 0.95 }, // 12: saia dir
      { x: wMax * 0.86,    y: botY + 0.02, v: 0.97 }, // 13: fundo dir
      { x: 0,              y: botY + 0.02, v: 0.99 }, // 14: fecha fundo centro
    ];

    for (let j = 0; j < M; j++) {
      const pt = section[j];
      positions.push(pt.x, pt.y, z);
      uvs.push(u, 1 - pt.v); // flipY = true no CanvasTexture
    }
  }

  for (let i = 0; i < N - 1; i++) {
    for (let j = 0; j < M - 1; j++) {
      const a = i * M + j;
      const b = (i + 1) * M + j;
      const c = (i + 1) * M + (j + 1);
      const d = i * M + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Gera a Estufa (Cabine de Vidro + Teto Pintado) com Tumblehome Real (~18°)
 * e afunilamento aerodinâmico em planta!
 */
function buildLoftedCabinGeometry(carDef) {
  const { length: L, width: W } = carDef.dimensions;
  const halfL = L * 0.5;
  const halfW = W * 0.5;
  const bt = carDef.bodyType;

  // Estações longitudinais da cabine
  let stations;
  if (bt === 'charger') {
    stations = [
      { z: -halfL * 0.16, yBase: 0.82, yTop: 0.87, wBase: 0.84, wTop: 0.78 },
      { z:  halfL * 0.08, yBase: 0.83, yTop: 1.32, wBase: 0.84, wTop: 0.68 },
      { z:  halfL * 0.34, yBase: 0.84, yTop: 1.34, wBase: 0.84, wTop: 0.68 },
      { z:  halfL * 0.54, yBase: 0.84, yTop: 1.30, wBase: 0.83, wTop: 0.67 },
      { z:  halfL * 0.88, yBase: 0.83, yTop: 0.89, wBase: 0.82, wTop: 0.74 },
    ];
  } else if (bt === 'supra' || bt === 'rx7') {
    stations = [
      { z: -halfL * 0.22, yBase: 0.79, yTop: 0.83, wBase: 0.82, wTop: 0.74 },
      { z:  halfL * 0.08, yBase: 0.81, yTop: 1.25, wBase: 0.82, wTop: 0.64 },
      { z:  halfL * 0.30, yBase: 0.82, yTop: 1.27, wBase: 0.82, wTop: 0.64 },
      { z:  halfL * 0.52, yBase: 0.83, yTop: 1.21, wBase: 0.80, wTop: 0.63 },
      { z:  halfL * 0.84, yBase: 0.83, yTop: 0.89, wBase: 0.76, wTop: 0.66 },
    ];
  } else {
    // Nissan Skyline GT-R R34 & Eclipse: perfil cupê esportivo realista
    stations = [
      { z: -halfL * 0.20, yBase: 0.81, yTop: 0.86, wBase: 0.83, wTop: 0.76 },
      { z:  halfL * 0.06, yBase: 0.82, yTop: 1.31, wBase: 0.84, wTop: 0.67 },
      { z:  halfL * 0.30, yBase: 0.83, yTop: 1.33, wBase: 0.84, wTop: 0.67 },
      { z:  halfL * 0.48, yBase: 0.84, yTop: 1.29, wBase: 0.83, wTop: 0.66 },
      { z:  halfL * 0.76, yBase: 0.85, yTop: 0.91, wBase: 0.80, wTop: 0.70 },
    ];
  }

  const M = 5; // esq base -> esq teto -> centro teto -> dir teto -> dir base
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    const u = i / (stations.length - 1);
    const xb = halfW * st.wBase;
    const xt = halfW * st.wTop;
    const crown = 0.032; // Curvatura suave transversal do teto/vidros

    const pts = [
      { x: -xb, y: st.yBase, v: 0.0 },
      { x: -xt, y: st.yTop,  v: 0.28 },
      { x: 0,   y: st.yTop + crown, v: 0.50 },
      { x: xt,  y: st.yTop,  v: 0.72 },
      { x: xb,  y: st.yBase, v: 1.0 },
    ];
    for (let j = 0; j < M; j++) {
      positions.push(pts[j].x, pts[j].y, st.z);
      uvs.push(u, pts[j].v);
    }
  }

  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < M - 1; j++) {
      const a = i * M + j;
      const b = (i + 1) * M + j;
      const c = (i + 1) * M + (j + 1);
      const d = i * M + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Roda realista com pneu perfil arredondado (LatheGeometry!), aro 6-raios JDM côncavo, disco perfurado e pinça Brembo!
function createRealisticWheel(rimColorHex, isLeft = true, radius = 0.365, width = 0.30) {
  const wheelGroup = new THREE.Group();

  // Pneu real com perfil arredondado (ombros curvados usando LatheGeometry)
  const hw = width * 0.5;
  const rRim = radius * 0.71;
  const tireProfile = [
    new THREE.Vector2(rRim, -hw * 0.90),
    new THREE.Vector2(radius * 0.95, -hw),
    new THREE.Vector2(radius, -hw * 0.72),
    new THREE.Vector2(radius, hw * 0.72),
    new THREE.Vector2(radius * 0.95, hw),
    new THREE.Vector2(rRim, hw * 0.90),
    new THREE.Vector2(rRim, -hw * 0.90),
  ];
  const tireGeo = new THREE.LatheGeometry(tireProfile, 28);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x13151a,
    roughness: 0.78,
    metalness: 0.08,
  });
  wheelGroup.add(new THREE.Mesh(tireGeo, tireMat));

  // Aro metálico externo (Lip profundo)
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: rimColorHex,
    roughness: 0.14,
    metalness: 0.94,
    clearcoat: 0.85,
  });
  const sideSign = isLeft ? -1 : 1;

  const lip = new THREE.Mesh(new THREE.TorusGeometry(rRim, 0.025, 10, 28), rimMat);
  lip.rotation.y = Math.PI / 2;
  lip.position.x = sideSign * (hw * 0.86);
  wheelGroup.add(lip);

  // Tambor interno escuro
  const barrelGeo = new THREE.CylinderGeometry(rRim * 0.98, rRim * 0.98, width * 0.84, 24);
  barrelGeo.rotateZ(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(barrelGeo, new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.45, metalness: 0.7 })));

  // Disco de freio perfurado brilhante + Pinça Brembo Dourada/Vermelha
  const discGeo = new THREE.CylinderGeometry(rRim * 0.82, rRim * 0.82, 0.035, 22);
  discGeo.rotateZ(Math.PI / 2);
  const discMesh = new THREE.Mesh(
    discGeo,
    new THREE.MeshStandardMaterial({ color: 0xbac4d2, roughness: 0.25, metalness: 0.92 })
  );
  discMesh.position.x = sideSign * 0.02;
  wheelGroup.add(discMesh);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, rRim * 0.42, rRim * 0.26),
    new THREE.MeshPhysicalMaterial({ color: 0xd9a020, roughness: 0.22, metalness: 0.7, clearcoat: 0.9 })
  );
  caliper.position.set(sideSign * 0.04, rRim * 0.38, -rRim * 0.38);
  wheelGroup.add(caliper);

  // 6 Raios côncavos inclinados para o centro (estilo Volk TE37 / Nismo LMGT4!)
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const spokeGroup = new THREE.Group();
    spokeGroup.rotation.x = angle;

    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.038, rRim * 0.94, 0.056), rimMat);
    spoke.position.set(sideSign * (hw * 0.78), rRim * 0.46, 0);
    // Concavidade real (raio inclina para dentro perto do cubo)
    spoke.rotation.z = sideSign * -0.16;
    spokeGroup.add(spoke);
    wheelGroup.add(spokeGroup);
  }

  // Cubo central cromado/esportivo
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(rRim * 0.25, rRim * 0.25, 0.055, 14),
    rimMat
  );
  hub.rotation.z = Math.PI / 2;
  hub.position.x = sideSign * (hw * 0.68);
  wheelGroup.add(hub);

  return wheelGroup;
}

/**
 * Constrói o modelo 3D realista completo do carro (jogador ou rival).
 */
export function buildPlayerCarMesh(carId, custom = {}, options = {}) {
  const carDef = getCarById(carId);
  const paintHex = custom.paint || carDef.defaults.paint;
  const neonId = custom.neon ?? carDef.defaults.neon;
  const rimHex = custom.rims || carDef.defaults.rims;
  const livery = custom.livery || carDef.defaults.livery;
  const spoiler = custom.spoiler || carDef.defaults.spoiler;
  const isPlayer = !!options.isPlayer;

  const { length: L, width: W } = carDef.dimensions;
  const halfL = L * 0.5;
  const halfW = W * 0.5;
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);

  // Materiais PBR automotivos de alto realismo
  const atlasTex = createCarBodyAtlasTexture(carDef, paintHex, livery);
  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    map: atlasTex,
    roughness: 0.14,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
  });

  const solidPaintMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    roughness: 0.14,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x050a14,
    roughness: 0.04,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.80, // Permite ver os bancos esportivos / rollbar lá dentro!
    reflectivity: 1.0,
  });

  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: getCarbonTexture(),
    color: 0x20242e,
    roughness: 0.25,
    metalness: 0.48,
    clearcoat: 0.75,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef4fc,
    roughness: 0.06,
    metalness: 0.98,
    clearcoat: 0.5,
  });

  const blackTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0a0c10,
    roughness: 0.58,
    metalness: 0.25,
  });

  // 1. Carroceria principal 3D contínua esculpida (com UVs de vinil e recortes de portas/capô!)
  const chassisGeo = buildLoftedChassisGeometry(carDef);
  const chassisMesh = new THREE.Mesh(chassisGeo, bodyPaintMat);
  chassisMesh.castShadow = isPlayer;
  chassisMesh.receiveShadow = true;
  bodyTilt.add(chassisMesh);

  // 2. Interior Real (Bancos Concha Esportivos, Painel com Tela Azul, Volante e Rollbar!)
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x151924, roughness: 0.7 });
  const seatAccentMat = new THREE.MeshStandardMaterial({ color: 0x0066dd, roughness: 0.5 });
  for (const sx of [-0.34, 0.34]) {
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.12), seatMat);
    backrest.position.set(sx, 0.88, 0.34);
    backrest.rotation.x = 0.22;
    bodyTilt.add(backrest);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.10), seatAccentMat);
    headrest.position.set(sx, 1.15, 0.39);
    bodyTilt.add(headrest);
  }
  const dash = new THREE.Mesh(new THREE.BoxGeometry(W * 0.66, 0.18, 0.34), blackTrimMat);
  dash.position.set(0, 0.88, -0.26);
  bodyTilt.add(dash);

  const gaugeScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.08, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x00ccff })
  );
  gaugeScreen.position.set(-0.34, 0.92, -0.10);
  bodyTilt.add(gaugeScreen);

  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 16), blackTrimMat);
  steeringWheel.position.set(-0.34, 0.92, -0.02);
  steeringWheel.rotation.x = -0.35;
  bodyTilt.add(steeringWheel);

  // 3. Cabine / Teto + Pilares A/B/C
  if (carDef.bodyType === 's2000') {
    const ws = new THREE.Mesh(new THREE.BoxGeometry(W * 0.74, 0.44, 0.05), glassMat);
    ws.position.set(0, 1.00, -0.32);
    ws.rotation.x = 0.56;
    bodyTilt.add(ws);

    for (const sx of [-1, 1]) {
      const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.48, 0.06), solidPaintMat);
      aPillar.position.set(sx * (W * 0.38), 1.00, -0.32);
      aPillar.rotation.x = 0.56;
      bodyTilt.add(aPillar);

      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 8, 16, Math.PI), chromeMat);
      hoop.position.set(sx * 0.34, 0.95, 0.72);
      bodyTilt.add(hoop);
    }
  } else {
    const cabinGeo = buildLoftedCabinGeometry(carDef);
    const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
    cabinMesh.castShadow = isPlayer;
    bodyTilt.add(cabinMesh);

    // Painel metálico pintado do teto (acompanha o tumblehome e largura real do teto!)
    const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(W * 0.64, 0.045, L * 0.24), solidPaintMat);
    roofPlate.position.set(0, 1.335, L * 0.13);
    bodyTilt.add(roofPlate);

    // Faixas duplas azuis no teto para Skyline R34
    if ((livery === 'signature' && carDef.bodyType === 'skyline') || livery === 'racing') {
      const stripeCol = carDef.bodyType === 'skyline' ? 0x0050f0 : (carDef.defaults.accent || 0x00aaff);
      const stMat = new THREE.MeshPhysicalMaterial({ color: stripeCol, roughness: 0.16, metalness: 0.6, clearcoat: 1.0 });
      for (const sx of [-0.14, 0.14]) {
        const rs = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.015, L * 0.24), stMat);
        rs.position.set(sx, 1.36, L * 0.13);
        bodyTilt.add(rs);
      }
    }

    // Pilares A e C bem ajustados à curvatura da cabine
    for (const sx of [-1, 1]) {
      const pillarA = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.54, 0.055), solidPaintMat);
      pillarA.position.set(sx * (W * 0.35), 1.07, -halfL * 0.07);
      pillarA.rotation.x = 0.75;
      pillarA.rotation.z = sx * 0.25;
      bodyTilt.add(pillarA);

      const pillarC = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.54, 0.09), solidPaintMat);
      pillarC.position.set(sx * (W * 0.34), 1.08, halfL * 0.61);
      pillarC.rotation.x = -0.80;
      pillarC.rotation.z = sx * 0.23;
      bodyTilt.add(pillarC);
    }

    if (carDef.bodyType === 'eclipse') {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.44), carbonMat);
      scoop.position.set(0, 1.39, L * 0.06);
      bodyTilt.add(scoop);
    }
  }

  // 4. Para-choque Dianteiro Esportivo Real (Intercooler, Grade, Emblema GT-R, Splitter alinhado ao para-choque!)
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, 0.04, 0.20), carbonMat);
  splitter.position.set(0, 0.22, -halfL + 0.03);
  bodyTilt.add(splitter);

  // Boca central profunda do para-choque + Intercooler metálico real
  const bumperRecess = new THREE.Mesh(new THREE.BoxGeometry(W * 0.50, 0.17, 0.06), blackTrimMat);
  bumperRecess.position.set(0, 0.36, -halfL + 0.01);
  bodyTilt.add(bumperRecess);

  const intercoolerMat = new THREE.MeshStandardMaterial({
    map: getMeshGrilleTexture(),
    color: 0xdce6f2,
    roughness: 0.26,
    metalness: 0.88,
  });
  const intercooler = new THREE.Mesh(new THREE.BoxGeometry(W * 0.46, 0.15, 0.04), intercoolerMat);
  intercooler.position.set(0, 0.36, -halfL - 0.005);
  bodyTilt.add(intercooler);

  // Entradas de ar laterais (brake ducts) no para-choque
  for (const sx of [-1, 1]) {
    const duct = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.05), blackTrimMat);
    duct.position.set(sx * (W * 0.34), 0.36, -halfL + 0.03);
    duct.rotation.y = sx * -0.18;
    bodyTilt.add(duct);
  }

  // Grade superior + Emblema vermelho GT-R no Skyline R34
  const upperGrille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.40, 0.08, 0.04), blackTrimMat);
  upperGrille.position.set(0, 0.53, -halfL + 0.01);
  bodyTilt.add(upperGrille);

  if (carDef.bodyType === 'skyline') {
    const gtrBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.055, 0.025),
      new THREE.MeshBasicMaterial({ color: 0xff1e2d })
    );
    gtrBadge.position.set(0.14, 0.53, -halfL - 0.012);
    bodyTilt.add(gtrBadge);
  }

  // Supercharger (Blower) cromado V8 no Dodge Charger R/T 1970!
  if (carDef.bodyType === 'charger') {
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.32, 0.72), chromeMat);
    blower.position.set(0, 1.00, -L * 0.22);
    bodyTilt.add(blower);
    const intake = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.13, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xd91122, roughness: 0.25, metalness: 0.5 })
    );
    intake.position.set(0, 1.20, -L * 0.27);
    bodyTilt.add(intake);
  }

  // Saias laterais esportivas e Cavidades escuras contidas dentro das caixas de roda!
  const frontWheelZ = -L * 0.31;
  const rearWheelZ = L * 0.31;
  const wheelX = W * 0.46;

  for (const sx of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.065, L * 0.38), carbonMat);
    skirt.position.set(sx * (halfW - 0.04), 0.21, 0.0);
    bodyTilt.add(skirt);

    // Arco preto interno da caixa de roda (bem contido dentro da lataria, sem nunca vazar no capô!)
    for (const wz of [frontWheelZ, rearWheelZ]) {
      const well = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.18, 16),
        blackTrimMat
      );
      well.rotation.z = Math.PI / 2;
      well.position.set(sx * (halfW - 0.28), 0.34, wz);
      bodyTilt.add(well);
    }

    // Retrovisores reais com haste de fixação e espelho
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.045), blackTrimMat);
    stalk.position.set(sx * (halfW * 0.88), 0.88, -L * 0.12);
    bodyTilt.add(stalk);

    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.085, 0.12), solidPaintMat);
    mirrorCap.position.set(sx * (halfW * 0.96), 0.90, -L * 0.12);
    mirrorCap.rotation.y = sx * -0.15;
    bodyTilt.add(mirrorCap);
  }

  // Difusor traseiro esportivo em fibra de carbono
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(W * 0.82, 0.16, 0.20), carbonMat);
  diffuser.position.set(0, 0.27, halfL - 0.04);
  bodyTilt.add(diffuser);
  for (const fx of [-0.42, -0.14, 0.14, 0.42]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.22), carbonMat);
    fin.position.set(fx, 0.25, halfL - 0.01);
    bodyTilt.add(fin);
  }

  // 5. Aerofólio
  if (spoiler !== 'none') {
    const spGroup = new THREE.Group();
    const rearZ = halfL - 0.18;
    const deckY = 0.88;
    if (spoiler === 'gt') {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.98, 0.05, 0.30), carbonMat);
      wing.position.set(0, deckY + 0.38, rearZ);
      wing.rotation.x = 0.10;
      spGroup.add(wing);

      for (const sx of [-0.48, 0.48]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.38, 0.18), solidPaintMat);
        strut.position.set(sx, deckY + 0.19, rearZ);
        spGroup.add(strut);
      }
      for (const sx of [-W * 0.49, W * 0.49]) {
        const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.22, 0.36), solidPaintMat);
        endplate.position.set(sx, deckY + 0.38, rearZ);
        spGroup.add(endplate);
      }
    } else if (spoiler === 'double') {
      for (const dy of [0.20, 0.39]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.96, 0.04, 0.24), carbonMat);
        wing.position.set(0, deckY + dy, rearZ);
        spGroup.add(wing);
      }
      for (const sx of [-0.52, 0.52]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.16), carbonMat);
        strut.position.set(sx, deckY + 0.21, rearZ);
        spGroup.add(strut);
      }
    } else if (spoiler === 'lip') {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 0.065, 0.20), carbonMat);
      lip.position.set(0, deckY + 0.05, rearZ + 0.06);
      lip.rotation.x = 0.24;
      spGroup.add(lip);
    }
    bodyTilt.add(spGroup);
  }

  // 6. Faróis Dianteiros Multi-Elemento (Máscara negra + 2 projetores Xenon + pisca âmbar)
  const projectorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdcf4ff,
    emissiveIntensity: 3.4,
    roughness: 0.05,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xff9900,
    emissive: 0xff7700,
    emissiveIntensity: 1.6,
  });

  for (const sx of [-1, 1]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.05), blackTrimMat);
    housing.position.set(sx * (W * 0.29), 0.53, -halfL + 0.02);
    housing.rotation.y = sx * -0.10;
    bodyTilt.add(housing);

    // 2 Projetores circulares dentro do farol
    for (const pxOff of [-0.07, 0.07]) {
      const proj = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.035, 12), projectorMat);
      proj.rotation.x = Math.PI / 2;
      proj.position.set(sx * (W * 0.29) + pxOff, 0.53, -halfL - 0.002);
      bodyTilt.add(proj);
    }

    // Seta âmbar no canto externo
    const blinker = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.035), amberMat);
    blinker.position.set(sx * (W * 0.37), 0.53, -halfL + 0.03);
    bodyTilt.add(blinker);
  }

  // Feixe suave no asfalto + SpotLight físico real
  const beamPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 2.6, 17),
    new THREE.MeshBasicMaterial({
      map: getHeadlightBeamTexture(),
      color: 0xd0eeff,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  beamPlane.rotation.x = -Math.PI / 2;
  beamPlane.position.set(0, 0.055, -halfL - 8.5);
  root.add(beamPlane);

  if (isPlayer) {
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, 0.4, -26);
    root.add(spotTarget);

    const headSpot = new THREE.SpotLight(0xdaf0ff, 26, 62, Math.PI * 0.24, 0.55, 1.35);
    headSpot.position.set(0, 0.82, -halfL - 0.1);
    headSpot.target = spotTarget;
    root.add(headSpot);
  }

  // 7. Lanternas Traseiras (As 4 icônicas lanternas redondas do Skyline R34 com anel LED + centro!)
  const brakeLightMats = [];
  const rearPanelZ = halfL - 0.015;
  const tailY = 0.67;

  const rearFascia = new THREE.Mesh(new THREE.BoxGeometry(W * 0.82, 0.22, 0.04), blackTrimMat);
  rearFascia.position.set(0, tailY, rearPanelZ - 0.01);
  bodyTilt.add(rearFascia);

  if (carDef.bodyType === 'skyline') {
    const circles = [
      { x: -W * 0.30, r: 0.105, isOuter: true },
      { x: -W * 0.16, r: 0.084, isOuter: false },
      { x:  W * 0.16, r: 0.084, isOuter: false },
      { x:  W * 0.30, r: 0.105, isOuter: true },
    ];
    for (const ci of circles) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xff1122,
        emissive: 0xff1122,
        emissiveIntensity: 3.0,
        roughness: 0.1,
      });
      brakeLightMats.push(mat);

      const bezel = new THREE.Mesh(new THREE.TorusGeometry(ci.r * 0.94, 0.015, 8, 22), blackTrimMat);
      bezel.position.set(ci.x, tailY, rearPanelZ + 0.012);
      bodyTilt.add(bezel);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(ci.r * 0.78, 0.025, 8, 22), mat);
      ring.position.set(ci.x, tailY, rearPanelZ + 0.015);
      bodyTilt.add(ring);

      const centerMat = ci.isOuter
        ? new THREE.MeshStandardMaterial({ color: 0xff9900, emissive: 0xff6600, emissiveIntensity: 0.6 })
        : mat;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(ci.r * 0.44, ci.r * 0.44, 0.02, 16), centerMat);
      core.rotation.x = Math.PI / 2;
      core.position.set(ci.x, tailY, rearPanelZ + 0.012);
      bodyTilt.add(core);
    }
  } else {
    for (const sx of [-1, 1]) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xff1122,
        emissive: 0xff1122,
        emissiveIntensity: 3.0,
        roughness: 0.12,
      });
      brakeLightMats.push(mat);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.04), mat);
      tl.position.set(sx * (W * 0.27), tailY, rearPanelZ + 0.01);
      bodyTilt.add(tl);
    }
  }

  // Placa traseira estilizada (`T4U 842` / `R34 GTR`)
  const plateC = document.createElement('canvas');
  plateC.width = 128;
  plateC.height = 48;
  const pctx = plateC.getContext('2d');
  pctx.fillStyle = '#e8f0f8';
  pctx.fillRect(0, 0, 128, 48);
  pctx.fillStyle = '#0055cc';
  pctx.fillRect(0, 0, 128, 12);
  pctx.fillStyle = '#111622';
  pctx.font = 'bold 20px monospace';
  pctx.textAlign = 'center';
  pctx.fillText(carDef.bodyType === 'skyline' ? 'T4U-842' : 'BAYVIEW', 64, 36);
  const plateTex = new THREE.CanvasTexture(plateC);
  plateTex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.40, 0.13, 0.02),
    new THREE.MeshStandardMaterial({ map: plateTex, emissive: 0x334455, emissiveIntensity: 0.4 })
  );
  plate.position.set(0, 0.46, rearPanelZ + 0.01);
  bodyTilt.add(plate);

  // 8. Escapamento titânio azulado (burned tip) + Chamas de Nitro + Backfire
  const nitroFlames = [];
  const backfireFlames = [];
  const exhaustPositions = carDef.bodyType === 'charger' || carDef.bodyType === 's2000'
    ? [-0.50, 0.50]
    : [0.44, 0.60];

  const burntTipMat = new THREE.MeshPhysicalMaterial({
    color: 0x6699ee,
    roughness: 0.15,
    metalness: 0.96,
    clearcoat: 0.8,
  });

  for (const ex of exhaustPositions) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.24, 14, 1, true), burntTipMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.24, halfL + 0.02);
    bodyTilt.add(pipe);

    const flameGroup = new THREE.Group();
    const outerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 1.55, 10),
      new THREE.MeshBasicMaterial({
        color: 0x00b8ff, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    outerCone.rotation.x = Math.PI / 2;
    outerCone.position.z = 0.78;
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

    flameGroup.position.set(ex, 0.24, halfL + 0.12);
    flameGroup.visible = false;
    bodyTilt.add(flameGroup);
    nitroFlames.push(flameGroup);

    const bf = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.85, 8),
      new THREE.MeshBasicMaterial({
        color: 0xff7711, transparent: true, opacity: 0.95,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    bf.rotation.x = Math.PI / 2;
    bf.position.set(ex, 0.24, halfL + 0.52);
    bf.visible = false;
    bodyTilt.add(bf);
    backfireFlames.push(bf);
  }

  // 9. Sombra de contato + Neon Underglow suave
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.44, L * 1.20),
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
    opacity: neonEnabled ? 0.85 : 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const underglowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 2.25, L * 1.52),
    underglowMat
  );
  underglowPlane.rotation.x = -Math.PI / 2;
  underglowPlane.position.y = 0.045;
  root.add(underglowPlane);

  const neonTubeMat = new THREE.MeshStandardMaterial({
    color: neonDef.hex,
    emissive: neonDef.hex,
    emissiveIntensity: 2.8,
  });
  for (const sx of [-1, 1]) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, L * 0.56), neonTubeMat);
    tube.position.set(sx * (halfW - 0.05), 0.18, 0.0);
    tube.visible = neonEnabled;
    bodyTilt.add(tube);
  }

  const neonLight = new THREE.PointLight(neonDef.hex, neonEnabled ? 4.2 : 0, 11, 1.6);
  neonLight.position.set(0, 0.42, 0);
  root.add(neonLight);

  // 10. 4 Rodas JDM realistas (LatheGeometry + raios côncavos + disco perfurado + pinça Brembo)
  const wheelY = 0.365;
  const frontPivots = [];
  const spinMeshes = [];

  for (const [x, z, isFront, isLeft] of [
    [-wheelX, frontWheelZ, true, true],
    [ wheelX, frontWheelZ, true, false],
    [-wheelX, rearWheelZ,  false, true],
    [ wheelX, rearWheelZ,  false, false],
  ]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, wheelY, z);
    const wMesh = createRealisticWheel(rimHex, isLeft, 0.365, 0.30);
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
 * Viatura Policial realista esculpida com giroflex HDR e faixas POLICE
 */
export function buildPoliceCarMesh() {
  const root = new THREE.Group();
  const policeDef = { bodyType: 'skyline', dimensions: { length: 4.80, width: 1.92, height: 1.34 }, defaults: { accent: '#ffffff' } };
  const L = 4.80, W = 1.92;

  const blackMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0f16, roughness: 0.18, metalness: 0.65, clearcoat: 1.0 });
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xeef3fa, roughness: 0.18, metalness: 0.35, clearcoat: 0.9 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x050a14, roughness: 0.05, metalness: 0.15, clearcoat: 1.0 });

  root.add(new THREE.Mesh(buildLoftedChassisGeometry(policeDef), blackMat));
  root.add(new THREE.Mesh(buildLoftedCabinGeometry(policeDef), glassMat));

  // Portas e teto brancos
  const whiteDoors = new THREE.Mesh(new THREE.BoxGeometry(W + 0.015, 0.44, L * 0.38), whiteMat);
  whiteDoors.position.set(0, 0.56, 0.05);
  root.add(whiteDoors);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(W * 0.64, 0.045, L * 0.24), whiteMat);
  roof.position.set(0, 1.34, L * 0.13);
  root.add(roof);

  const bullbar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.62, 0.32, 0.14), blackMat);
  bullbar.position.set(0, 0.48, -L * 0.5 - 0.06);
  root.add(bullbar);

  const barY = 1.43;
  const redMat = new THREE.MeshStandardMaterial({ color: 0xff1122, emissive: 0xff1122, emissiveIntensity: 5.0 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x0088ff, emissive: 0x0088ff, emissiveIntensity: 5.0 });

  const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.20), redMat);
  redLamp.position.set(-0.26, barY, 0.28);
  root.add(redLamp);

  const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.20), blueMat);
  blueLamp.position.set(0.26, barY, 0.28);
  root.add(blueLamp);

  const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff4ff, emissiveIntensity: 3.0 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xff1122, emissive: 0xff1122, emissiveIntensity: 2.8 });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.10, 0.05), hlMat);
    hl.position.set(sx * 0.58, 0.56, -L * 0.5 + 0.02);
    root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.10, 0.05), tlMat);
    tl.position.set(sx * 0.56, 0.66, L * 0.5 - 0.01);
    root.add(tl);
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.42, L * 1.18),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.85, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.032;
  root.add(shadow);

  const wheels = [];
  for (const [x, z, isLeft] of [[-W * 0.47, -L * 0.31, true], [W * 0.47, -L * 0.31, false], [-W * 0.47, L * 0.31, true], [W * 0.47, L * 0.31, false]]) {
    const w = createRealisticWheel('#20242c', isLeft, 0.365, 0.28);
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
 * Carros de trânsito NPC esculpidos com pintura clearcoat realista
 */
const TRAFFIC_COLORS = [0x2a3b4e, 0x5c2228, 0x224436, 0x5d6470, 0x826a36, 0x382d56, 0x9aa4b2, 0x6b2824];
export function buildTrafficCarMesh(variant = 0) {
  const root = new THREE.Group();
  const isSuv = variant % 3 === 0;
  const L = isSuv ? 4.55 : 4.30;
  const W = isSuv ? 1.88 : 1.78;
  const tDef = { bodyType: isSuv ? 'charger' : 'skyline', dimensions: { length: L, width: W, height: 1.32 }, defaults: { accent: '#ffffff' } };

  const col = TRAFFIC_COLORS[variant % TRAFFIC_COLORS.length];
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.22, metalness: 0.58, clearcoat: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x060b14, roughness: 0.06, metalness: 0.15, clearcoat: 0.95 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.82 });

  root.add(new THREE.Mesh(buildLoftedChassisGeometry(tDef), bodyMat));
  const cabin = new THREE.Mesh(buildLoftedCabinGeometry(tDef), glassMat);
  if (isSuv) cabin.scale.set(1, 1.12, 1.15);
  root.add(cabin);

  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff2cf, emissive: 0xffe4a8, emissiveIntensity: 2.5 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xff1522, emissive: 0xff1522, emissiveIntensity: 2.4 });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.04), hlMat);
    hl.position.set(sx * (W * 0.31), 0.56, -L * 0.5 + 0.02);
    root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.10, 0.04), tlMat);
    tl.position.set(sx * (W * 0.31), 0.64, L * 0.5 - 0.01);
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
  for (const [x, z] of [[-W * 0.46, -L * 0.30], [W * 0.46, -L * 0.30], [-W * 0.46, L * 0.30], [W * 0.46, L * 0.30]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.34, z);
    root.add(w);
  }

  return { root, length: L, width: W };
}
