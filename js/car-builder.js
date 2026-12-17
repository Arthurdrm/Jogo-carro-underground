import * as THREE from '../vendor/three/three.module.min.js';
import { getCarById, getNeonDef } from './cars-data.js';

// --- Cache de Texturas Auxiliares ---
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
  g.addColorStop(0.0, 'rgba(0,0,0,0.95)');
  g.addColorStop(0.58, 'rgba(0,0,0,0.72)');
  g.addColorStop(0.84, 'rgba(0,0,0,0.25)');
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
  g.addColorStop(0.0, 'rgba(225,245,255,0.60)');
  g.addColorStop(0.45, 'rgba(180,224,255,0.18)');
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
      ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#202632' : '#101319';
      ctx.fillRect(x, y, 4, 4);
      ctx.fillRect(x + 4, y + 4, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  carbonTexCache = tex;
  return tex;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// =========================================================================
// TEXTURAS DE ALTA DEFINIÇÃO (PS2 / NFS UNDERGROUND 2 BAKED SHADING)
// =========================================================================

/**
 * Atlas 1024x1024 da Lataria (Laterais + Capô + Porta-Malas) com:
 * - Sombreamento AO (Ambient Occlusion) em volta dos para-lamas, saias e vincos
 * - Recortes de porta, capô, porta-malas, maçanetas cromadas/pretas, tanque
 * - Vinis fiéis do filme (Skyline R34 Brian, Supra, Eclipse, RX-7, Charger, S2000)
 */
function createBodyAtlasTexture(carDef, paintHex, liveryStyle) {
  const W = 1024, H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Pintura base
  ctx.fillStyle = paintHex;
  ctx.fillRect(0, 0, W, H);

  // Baked AO nas bordas inferiores e sombreado metálico realista
  const drawSideGradient = (yStart, yEnd, flip) => {
    const g = ctx.createLinearGradient(0, flip ? yEnd : yStart, 0, flip ? yStart : yEnd);
    g.addColorStop(0.00, 'rgba(0,0,0,0.38)');
    g.addColorStop(0.22, 'rgba(0,0,0,0.08)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.08)');
    g.addColorStop(0.88, 'rgba(255,255,255,0.16)');
    g.addColorStop(1.00, 'rgba(0,0,0,0.10)');
    ctx.fillStyle = g;
    ctx.fillRect(0, Math.min(yStart, yEnd), W, Math.abs(yEnd - yStart));
  };
  drawSideGradient(0, H * 0.36, false);
  drawSideGradient(H * 0.64, H, true);

  // Helper simétrico para os dois lados (vLeft = 0.04..0.36, vRight = 0.96..0.64)
  const drawBothSides = (fn) => {
    ctx.save();
    fn(yFrac => (0.04 + yFrac * 0.32) * H, false);
    ctx.restore();
    ctx.save();
    fn(yFrac => (0.96 - yFrac * 0.32) * H, true);
    ctx.restore();
  };

  // --- 1. Vinis / Decalques ---
  if (liveryStyle === 'signature') {
    if (carDef.bodyType === 'skyline') {
      // Livery exato do Nissan Skyline GT-R R34 do Brian O'Conner
      // Faixas duplas azul-royal no capô e porta-malas
      ctx.fillStyle = '#004ce8';
      ctx.fillRect(22, H * 0.456, 335, H * 0.034);
      ctx.fillRect(22, H * 0.510, 335, H * 0.034);
      ctx.fillRect(830, H * 0.456, 175, H * 0.034);
      ctx.fillRect(830, H * 0.510, 175, H * 0.034);

      ctx.fillStyle = '#26d6ff';
      ctx.fillRect(22, H * 0.451, 335, 3);
      ctx.fillRect(22, H * 0.546, 335, 3);

      drawBothSides((yFn) => {
        ctx.fillStyle = '#004ce8';
        // Faixa inferior da saia até traseira
        ctx.beginPath();
        ctx.moveTo(42, yFn(0.27));
        ctx.lineTo(975, yFn(0.27));
        ctx.lineTo(975, yFn(0.14));
        ctx.lineTo(42, yFn(0.14));
        ctx.closePath();
        ctx.fill();

        // Faixa superior subindo na porta para o para-lama traseiro
        ctx.beginPath();
        ctx.moveTo(42, yFn(0.46));
        ctx.lineTo(395, yFn(0.46));
        ctx.lineTo(488, yFn(0.76));
        ctx.lineTo(975, yFn(0.76));
        ctx.lineTo(975, yFn(0.57));
        ctx.lineTo(506, yFn(0.57));
        ctx.lineTo(415, yFn(0.32));
        ctx.lineTo(42, yFn(0.32));
        ctx.closePath();
        ctx.fill();

        // Quadradinhos do para-lama dianteiro
        ctx.fillStyle = '#003cc4';
        for (let i = 0; i < 6; i++) {
          const bx = 278 + i * 22;
          const yA = yFn(0.48);
          const yB = yFn(i % 2 === 0 ? 0.68 : 0.56);
          ctx.fillRect(bx, Math.min(yA, yB), 13, Math.abs(yB - yA));
        }

        ctx.fillStyle = '#26d6ff';
        ctx.fillRect(42, Math.min(yFn(0.11), yFn(0.13)), 933, 4);
      });
    } else if (carDef.bodyType === 'supra') {
      drawBothSides((yFn) => {
        ctx.fillStyle = '#20eb58';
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
        ctx.lineWidth = 5;
        ctx.stroke();
      });
    } else if (carDef.bodyType === 'eclipse') {
      ctx.fillStyle = '#11151e';
      ctx.fillRect(48, H * 0.44, 305, H * 0.12);
      drawBothSides((yFn) => {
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
      drawBothSides((yFn) => {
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
      drawBothSides((yFn) => {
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
      drawBothSides((yFn) => {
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
    ctx.fillRect(22, H * 0.456, 975, H * 0.036);
    ctx.fillRect(22, H * 0.508, 975, H * 0.036);
  } else if (liveryStyle === 'tribal') {
    drawBothSides((yFn) => {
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

  // --- 2. Detalhes Realistas de Lataria (Panel Gaps, Entradas no Capô, Maçanetas, Sombras AO) ---
  // Vincos e entradas de ar NACA no capô
  ctx.strokeStyle = 'rgba(0,0,0,0.52)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(55, H * 0.405);
  ctx.lineTo(340, H * 0.392);
  ctx.lineTo(340, H * 0.608);
  ctx.lineTo(55, H * 0.595);
  ctx.stroke();

  if (carDef.bodyType === 'skyline' || carDef.bodyType === 'supra' || carDef.bodyType === 'rx7') {
    // Saídas de calor do capô (V-spec / TRD) com sombra interna real
    ctx.fillStyle = '#0d1016';
    ctx.fillRect(150, H * 0.425, 58, 16);
    ctx.fillRect(150, H * 0.560, 58, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(208, H * 0.425, 3, 16);
    ctx.fillRect(208, H * 0.560, 3, 16);
  }

  // Recorte do porta-malas
  ctx.strokeStyle = 'rgba(0,0,0,0.48)';
  ctx.beginPath();
  ctx.moveTo(815, H * 0.405);
  ctx.lineTo(968, H * 0.405);
  ctx.lineTo(968, H * 0.595);
  ctx.lineTo(815, H * 0.595);
  ctx.stroke();

  // Portas, vinco lateral (character line), saia de carbono, maçanetas e pisca
  drawBothSides((yFn, isRight) => {
    // Saia lateral inferior escura estilo carbono/borracha
    const ySkirt0 = Math.min(yFn(0.0), yFn(0.08));
    const ySkirt1 = Math.max(yFn(0.0), yFn(0.08));
    ctx.fillStyle = '#11141c';
    ctx.fillRect(140, ySkirt0, 740, ySkirt1 - ySkirt0);

    // Arco de sombra AO em volta das caixas de roda (u = 0.21 e u = 0.79)
    for (const wx of [215, 810]) {
      const wg = ctx.createRadialGradient(wx, yFn(0.08), 35, wx, yFn(0.08), 105);
      wg.addColorStop(0, 'rgba(0,0,0,0.65)');
      wg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wg;
      ctx.fillRect(wx - 110, Math.min(yFn(0.0), yFn(0.65)), 220, Math.abs(yFn(0.65) - yFn(0.0)));
    }

    // Linhas das portas e para-choques
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(148, yFn(0.05));
    ctx.lineTo(138, yFn(0.86));
    ctx.moveTo(880, yFn(0.05));
    ctx.lineTo(892, yFn(0.86));
    ctx.moveTo(335, yFn(0.10));
    ctx.lineTo(335, yFn(0.92));
    ctx.moveTo(672, yFn(0.10));
    ctx.lineTo(672, yFn(0.92));
    ctx.moveTo(335, yFn(0.12));
    ctx.lineTo(672, yFn(0.12));
    ctx.stroke();

    // Vinco lateral sutil (highlight + sombra)
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(80, yFn(0.80), 860, 2);

    // Maçaneta embutida com sombra
    ctx.fillStyle = '#0e1218';
    const mhY = Math.min(yFn(0.76), yFn(0.70));
    ctx.fillRect(602, mhY, 38, Math.abs(yFn(0.76) - yFn(0.70)) + 4);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(604, mhY + 2, 34, 3);

    // Pisca lateral âmbar no para-lama dianteiro
    ctx.fillStyle = '#ff9810';
    ctx.fillRect(284, Math.min(yFn(0.55), yFn(0.50)), 20, 7);

    if (isRight) {
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(770, Math.min(yFn(0.80), yFn(0.70)), 28, 24);
    }
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Texturas Frontal e Traseira de Alta Resolução (1024x512):
 * Desenha os faróis, grade, intercooler, emblema GT-R, lanternas redondas e placa
 * diretamente na geometria frontal e traseira com mapas Diffuso + Emissive!
 */
function createFrontFaceTextures(carDef, paintHex, liveryStyle) {
  const W = 1024, H = 512;
  const diffC = document.createElement('canvas');
  const emC = document.createElement('canvas');
  diffC.width = emC.width = W;
  diffC.height = emC.height = H;

  const ctx = diffC.getContext('2d');
  const ectx = emC.getContext('2d');

  // Fundo na cor do carro + sombreado do para-choque inferior
  ctx.fillStyle = paintHex;
  ctx.fillRect(0, 0, W, H);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, 'rgba(255,255,255,0.16)');
  bg.addColorStop(0.5, 'rgba(0,0,0,0.0)');
  bg.addColorStop(1.0, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Faixas do Brian descendo pelo para-choque frontal (no R34)
  if (liveryStyle === 'signature' && carDef.bodyType === 'skyline') {
    ctx.fillStyle = '#004ce8';
    ctx.fillRect(W * 0.44, 0, W * 0.045, H * 0.42);
    ctx.fillRect(W * 0.515, 0, W * 0.045, H * 0.42);
  }

  // Lip / Splitter inferior preto carbono na base (H * 0.85..1.0)
  ctx.fillStyle = '#11141a';
  ctx.fillRect(0, H * 0.86, W, H * 0.14);

  // Boca Central do Para-choque + Intercooler GReddy real! (H * 0.54..0.85)
  const icX = W * 0.25, icY = H * 0.53, icW = W * 0.50, icH = H * 0.30;
  ctx.fillStyle = '#07090d';
  ctx.beginPath();
  ctx.moveTo(icX + 24, icY);
  ctx.lineTo(icX + icW - 24, icY);
  ctx.lineTo(icX + icW, icY + icH);
  ctx.lineTo(icX, icY + icH);
  ctx.closePath();
  ctx.fill();

  // Miolo metálico do intercooler com aletas horizontais e sombreamento 3D
  const mX = icX + 34, mY = icY + 18, mW = icW - 68, mH = icH - 30;
  const ig = ctx.createLinearGradient(mX, mY, mX, mY + mH);
  ig.addColorStop(0.0, '#6c7685');
  ig.addColorStop(0.3, '#cfd8e4');
  ig.addColorStop(0.7, '#9ca8b8');
  ig.addColorStop(1.0, '#555e6a');
  ctx.fillStyle = ig;
  ctx.fillRect(mX, mY, mW, mH);

  ctx.fillStyle = 'rgba(10,14,20,0.45)';
  for (let y = mY + 6; y < mY + mH; y += 9) ctx.fillRect(mX, y, mW, 3);
  for (let x = mX + 18; x < mX + mW; x += 28) ctx.fillRect(x, mY, 2, mH);

  // Tubos laterais azuis de silicone do intercooler
  ctx.fillStyle = '#0055dd';
  ctx.fillRect(mX - 18, mY + 15, 18, mH - 30);
  ctx.fillRect(mX + mW, mY + 15, 18, mH - 30);

  // Entradas laterais de freio no para-choque
  for (const sx of [W * 0.08, W * 0.78]) {
    ctx.fillStyle = '#090b10';
    ctx.fillRect(sx, H * 0.56, W * 0.14, H * 0.24);
    ctx.fillStyle = '#1b202a';
    ctx.fillRect(sx + 8, H * 0.66, W * 0.14 - 16, 6);
  }

  // Grade Superior
  if (carDef.bodyType === 'charger') {
    // Grade inteiriça preta/cromada clássica do Charger 1970 (esconde os faróis atrás da grade!)
    ctx.fillStyle = '#0d1016';
    ctx.fillRect(W * 0.08, H * 0.25, W * 0.84, H * 0.22);
    ctx.strokeStyle = '#d4dde8';
    ctx.lineWidth = 10;
    ctx.strokeRect(W * 0.08, H * 0.25, W * 0.84, H * 0.22);
    // Para-choque cromado clássico
    ctx.fillStyle = '#dce4ee';
    ctx.fillRect(W * 0.04, H * 0.48, W * 0.92, H * 0.12);

    // Faróis redondos brilhando suavemente atrás da grade
    for (const lx of [W * 0.18, W * 0.27, W * 0.73, W * 0.82]) {
      ctx.fillStyle = '#fff5df';
      ectx.fillStyle = '#ffe9bd';
      ctx.beginPath(); ctx.arc(lx, H * 0.36, 22, 0, Math.PI * 2); ctx.fill();
      ectx.beginPath(); ectx.arc(lx, H * 0.36, 22, 0, Math.PI * 2); ectx.fill();
    }
  } else {
    // Grade central superior (Skyline R34 / Supra / etc.)
    const gx = W * 0.30, gy = H * 0.27, gw = W * 0.40, gh = H * 0.16;
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(gx, gy, gw, gh);
    // Malha fina
    ctx.fillStyle = '#252c38';
    for (let y = gy + 6; y < gy + gh; y += 8) ctx.fillRect(gx + 4, y, gw - 8, 3);

    if (carDef.bodyType === 'skyline') {
      // Barra central pintada da grade R34 + Badge vermelho GT-R
      ctx.fillStyle = paintHex;
      ctx.fillRect(gx, gy + gh * 0.42, gw, gh * 0.18);
      ctx.fillStyle = '#e61224';
      ctx.fillRect(gx + gw * 0.65, gy + gh * 0.18, 42, 24);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GTR', gx + gw * 0.65 + 21, gy + gh * 0.18 + 17);
    }

    // Faróis Dianteiros Multi-Refletor Esportivos (Esquerdo e Direito)
    const drawHeadlight = (isRight) => {
      const hx = isRight ? W * 0.72 : W * 0.06;
      const hw = W * 0.22;
      const hy = H * 0.24;
      const hh = H * 0.21;

      // Carcaça angular esportiva (máscara negra)
      ctx.fillStyle = '#0c1016';
      ctx.beginPath();
      if (!isRight) {
        ctx.moveTo(hx, hy + 18);
        ctx.lineTo(hx + hw, hy);
        ctx.lineTo(hx + hw - 14, hy + hh);
        ctx.lineTo(hx + 12, hy + hh);
      } else {
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx + hw, hy + 18);
        ctx.lineTo(hx + hw - 12, hy + hh);
        ctx.lineTo(hx + 14, hy + hh);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#607088';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Duplo projetor Xenon interno (refletor + lâmpada brilhante!)
      const c1x = isRight ? hx + hw * 0.30 : hx + hw * 0.70;
      const c2x = isRight ? hx + hw * 0.62 : hx + hw * 0.38;
      const cy = hy + hh * 0.52;

      for (const cx of [c1x, c2x]) {
        // Parábola cromada
        const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 28);
        rg.addColorStop(0.0, '#ffffff');
        rg.addColorStop(0.5, '#bce4ff');
        rg.addColorStop(0.85, '#3b4a5e');
        rg.addColorStop(1.0, '#10151d');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(cx, cy, 28, 0, Math.PI * 2); ctx.fill();

        const eg = ectx.createRadialGradient(cx, cy, 4, cx, cy, 28);
        eg.addColorStop(0.0, '#ffffff');
        eg.addColorStop(0.55, '#99ddff');
        eg.addColorStop(1.0, '#000000');
        ectx.fillStyle = eg;
        ectx.beginPath(); ectx.arc(cx, cy, 28, 0, Math.PI * 2); ectx.fill();
      }

      // Pisca âmbar no canto externo do farol
      const bx = isRight ? hx + hw * 0.84 : hx + hw * 0.16;
      ctx.fillStyle = '#ff9911';
      ctx.fillRect(bx - 12, cy - 16, 24, 32);
      ectx.fillStyle = '#aa5500';
      ectx.fillRect(bx - 12, cy - 16, 24, 32);
    };

    drawHeadlight(false);
    drawHeadlight(true);
  }

  const map = new THREE.CanvasTexture(diffC);
  const emissiveMap = new THREE.CanvasTexture(emC);
  map.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

/**
 * Textura Traseira 1024x512 com as 4 Lanternas Redondas icônicas do R34 (ou esportivas dos outros),
 * Placa `T4U-842`, Emblema, Difusor de Carbono e Sombreamento Realista!
 */
function createRearFaceTextures(carDef, paintHex, liveryStyle) {
  const W = 1024, H = 512;
  const diffC = document.createElement('canvas');
  const emC = document.createElement('canvas');
  diffC.width = emC.width = W;
  diffC.height = emC.height = H;

  const ctx = diffC.getContext('2d');
  const ectx = emC.getContext('2d');

  ctx.fillStyle = paintHex;
  ctx.fillRect(0, 0, W, H);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  if (liveryStyle === 'signature' && carDef.bodyType === 'skyline') {
    ctx.fillStyle = '#004ce8';
    ctx.fillRect(W * 0.44, 0, W * 0.045, H * 0.45);
    ctx.fillRect(W * 0.515, 0, W * 0.045, H * 0.45);
  }

  // Difusor traseiro inferior escuro + aletas
  ctx.fillStyle = '#10131a';
  ctx.fillRect(W * 0.06, H * 0.72, W * 0.88, H * 0.28);

  // Reentrância da placa traseira + Placa T4U-842
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(W * 0.37, H * 0.42, W * 0.26, H * 0.22);
  ctx.fillStyle = '#eef4fa';
  ctx.fillRect(W * 0.39, H * 0.45, W * 0.22, H * 0.16);
  ctx.fillStyle = '#0050c8';
  ctx.fillRect(W * 0.39, H * 0.45, W * 0.22, H * 0.04);
  ctx.fillStyle = '#141923';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(carDef.bodyType === 'skyline' ? 'T4U-842' : 'BAYVIEW', W * 0.50, H * 0.585);
  ectx.fillStyle = '#223344';
  ectx.fillRect(W * 0.39, H * 0.45, W * 0.22, H * 0.16);

  // Lanternas Traseiras
  if (carDef.bodyType === 'skyline') {
    // 4 lanternas redondas clássicas do Nissan Skyline GT-R R34!
    const circles = [
      { x: W * 0.14, y: H * 0.38, r: 52, outer: true },
      { x: W * 0.28, y: H * 0.38, r: 40, outer: false },
      { x: W * 0.72, y: H * 0.38, r: 40, outer: false },
      { x: W * 0.86, y: H * 0.38, r: 52, outer: true },
    ];
    for (const ci of circles) {
      // Aro preto de acabamento
      ctx.fillStyle = '#0e1118';
      ctx.beginPath(); ctx.arc(ci.x, ci.y, ci.r + 6, 0, Math.PI * 2); ctx.fill();

      // Anel LED vermelho intenso
      ctx.fillStyle = '#d90e1d';
      ctx.beginPath(); ctx.arc(ci.x, ci.y, ci.r, 0, Math.PI * 2); ctx.fill();

      ectx.strokeStyle = '#ff1528';
      ectx.lineWidth = ci.r * 0.36;
      ectx.beginPath(); ectx.arc(ci.x, ci.y, ci.r * 0.74, 0, Math.PI * 2); ectx.stroke();

      // Centro da lanterna (âmbar/seta nas externas, vermelho/ré nas internas)
      ctx.fillStyle = ci.outer ? '#ff8811' : '#881118';
      ctx.beginPath(); ctx.arc(ci.x, ci.y, ci.r * 0.42, 0, Math.PI * 2); ctx.fill();

      if (ci.outer) {
        ectx.fillStyle = '#ff6600';
        ectx.beginPath(); ectx.arc(ci.x, ci.y, ci.r * 0.32, 0, Math.PI * 2); ectx.fill();
      }
    }
  } else {
    // Lanternas esportivas horizontais estilo Supra / RX-7 / Charger / Eclipse / S2000
    for (const lx of [W * 0.08, W * 0.68]) {
      const lw = W * 0.24, ly = H * 0.30, lh = H * 0.16;
      ctx.fillStyle = '#12080c';
      ctx.fillRect(lx - 4, ly - 4, lw + 8, lh + 8);
      ctx.fillStyle = '#e01122';
      ctx.fillRect(lx, ly, lw, lh);
      ectx.fillStyle = '#ff1528';
      ectx.fillRect(lx + 6, ly + 8, lw - 12, lh - 24);
      // Faixa de seta âmbar/ré
      ctx.fillStyle = '#ff9911';
      ctx.fillRect(lx + 8, ly + lh - 18, lw * 0.35, 12);
    }
  }

  const map = new THREE.CanvasTexture(diffC);
  const emissiveMap = new THREE.CanvasTexture(emC);
  map.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

/**
 * Textura 1024x1024 dedicada à Cabine / Estufa Contínua (Vidros + Pilares A/B/C + Teto Pintado!)
 * Como é aplicada sobre a malha contínua da cabine, pilares e vidros se fundem perfeitamente!
 * U (x da imagem): 0.0 = ponta do para-brisa, 0.32 = topo A, 0.66 = topo C, 1.0 = base vidro traseiro
 * V (y da imagem): 0.0..0.24 = Janela Esq, 0.24..0.76 = Teto/Para-brisa/Vigia, 0.76..1.0 = Janela Dir
 */
function createCabinAtlasTextures(carDef, paintHex, liveryStyle) {
  const W = 1024, H = 1024;
  const diffC = document.createElement('canvas');
  const alphaC = document.createElement('canvas');
  const roughC = document.createElement('canvas');

  diffC.width = alphaC.width = roughC.width = W;
  diffC.height = alphaC.height = roughC.height = H;

  const dctx = diffC.getContext('2d');
  const actx = alphaC.getContext('2d');
  const rctx = roughC.getContext('2d');

  // Base opaca na cor da carroceria (pilares e teto!)
  dctx.fillStyle = paintHex;
  dctx.fillRect(0, 0, W, H);

  actx.fillStyle = '#ffffff'; // Opaco por padrão (pilares e teto)
  actx.fillRect(0, 0, W, H);

  rctx.fillStyle = 'rgb(36,36,36)'; // Pintura clearcoat
  rctx.fillRect(0, 0, W, H);

  // Faixas duplas azuis no teto (Skyline R34)
  if ((liveryStyle === 'signature' && carDef.bodyType === 'skyline') || liveryStyle === 'racing') {
    const col = carDef.bodyType === 'skyline' ? '#004ce8' : (carDef.defaults.accent || '#00aaff');
    dctx.fillStyle = col;
    dctx.fillRect(W * 0.30, H * 0.415, W * 0.40, H * 0.068);
    dctx.fillRect(W * 0.30, H * 0.517, W * 0.40, H * 0.068);
  }

  // Helper para desenhar uma área de vidro com moldura preta (black frit) e leve translucidez!
  const drawGlassArea = (x, y, w, h, round = 14) => {
    // Borracha/frit preta de vedação ao redor do vidro
    dctx.fillStyle = '#0a0d12';
    dctx.beginPath();
    dctx.roundRect(x - 10, y - 10, w + 20, h + 20, round + 6);
    dctx.fill();

    // Vidro fumê azulado/esverdeado automotivo realista
    const gg = dctx.createLinearGradient(x, y, x + w, y + h);
    gg.addColorStop(0.0, '#0c1824');
    gg.addColorStop(0.5, '#070f18');
    gg.addColorStop(1.0, '#0b1622');
    dctx.fillStyle = gg;
    dctx.beginPath();
    dctx.roundRect(x, y, w, h, round);
    dctx.fill();

    // Semi-transparente no alphaMap para deixar entrever bancos concha / rollbar!
    actx.fillStyle = 'rgb(200,200,200)';
    actx.beginPath();
    actx.roundRect(x, y, w, h, round);
    actx.fill();

    // Vidro polido super reflexivo (roughness ~ 0.03)
    rctx.fillStyle = 'rgb(8,8,8)';
    rctx.beginPath();
    rctx.roundRect(x, y, w, h, round);
    rctx.fill();
  };

  // Para-brisa dianteiro (u = 0.03 .. 0.30, v = 0.27 .. 0.73)
  drawGlassArea(W * 0.035, H * 0.28, W * 0.26, H * 0.44, 18);

  // Vigia traseiro (u = 0.70 .. 0.96, v = 0.29 .. 0.71)
  drawGlassArea(W * 0.705, H * 0.295, W * 0.26, H * 0.41, 18);

  // Janelas Laterais (Esquerda: H * 0.02..0.22 | Direita: H * 0.78..0.98) com Coluna B preta no meio!
  for (const [yBase, hSide] of [[H * 0.025, H * 0.195], [H * 0.780, H * 0.195]]) {
    // Vidro da porta dianteira
    drawGlassArea(W * 0.22, yBase, W * 0.34, hSide, 12);
    // Vidro lateral traseiro (quarter window)
    drawGlassArea(W * 0.60, yBase + 14, W * 0.20, hSide - 28, 12);
    // Coluna B em preto piano separando as duas janelas
    dctx.fillStyle = '#0c0f16';
    dctx.fillRect(W * 0.56, yBase - 6, W * 0.036, hSide + 12);
    actx.fillStyle = '#ffffff';
    actx.fillRect(W * 0.56, yBase - 6, W * 0.036, hSide + 12);
  }

  const map = new THREE.CanvasTexture(diffC);
  const alphaMap = new THREE.CanvasTexture(alphaC);
  const roughnessMap = new THREE.CanvasTexture(roughC);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, alphaMap, roughnessMap };
}

// =========================================================================
// GERADOR DE MALHAS 3D AUTOMOTIVAS COM ARCOS DE RODA REAIS E GRUPOS UV
// =========================================================================

/**
 * Constrói a carroceria 3D completa com 52 estações Z,
 * arcos de para-lama circulares reais em 3D (com cavidade interna para os pneus),
 * e grupos de materiais separados para Lataria, Frente, Traseira e Cavidades!
 */
function buildRealisticCarBodyGeometry(carDef) {
  const { length: L, width: W } = carDef.dimensions;
  const halfL = L * 0.5;
  const halfW = W * 0.5;
  const bt = carDef.bodyType;

  const frontWheelZ = -L * 0.305;
  const rearWheelZ = L * 0.305;
  const wheelY = 0.345;
  const archRadius = 0.405; // Folga realista acima do pneu (raio 0.34m)

  // Gera estações longitudinais ao longo de Z (alta densidade nas pontas e nos 4 arcos de roda!)
  const bodyZSet = new Set();
  for (let k = 0; k <= 28; k++) {
    bodyZSet.add(-halfL + (k / 28) * L);
  }
  bodyZSet.add(-halfL + 0.05);
  bodyZSet.add(halfL - 0.05);
  for (const wz of [frontWheelZ, rearWheelZ]) {
    for (let k = -6; k <= 6; k++) {
      const z = wz + (k / 6) * archRadius;
      if (z > -halfL + 0.12 && z < halfL - 0.12) bodyZSet.add(Number(z.toFixed(4)));
    }
  }
  const bodyZs = Array.from(bodyZSet).sort((a, b) => a - b);

  // Adiciona 2 anéis de fechamento frontal (antes de bodyZs[0]) e 2 anéis traseiros (depois de bodyZs[last])
  // Mantém z estritamente crescente para que todas as normais apontem para FORA!
  const stationsMeta = [
    { z: -halfL - 0.045, capScale: 0.02, capCenterY: 0.45, zone: 'front' },
    { z: -halfL - 0.022, capScale: 0.56, capCenterY: 0.45, zone: 'front' },
    ...bodyZs.map((z, idx) => ({
      z,
      capScale: 1.0,
      capCenterY: 0,
      zone: idx === 0 ? 'front_edge' : (idx === bodyZs.length - 1 ? 'rear_edge' : 'body'),
    })),
    { z: halfL + 0.020, capScale: 0.58, capCenterY: 0.52, zone: 'rear' },
    { z: halfL + 0.036, capScale: 0.02, capCenterY: 0.52, zone: 'rear' },
  ];

  const N = stationsMeta.length;
  const M = 17;

  const positions = [];
  const uvs = [];

  for (let i = 0; i < N; i++) {
    const meta = stationsMeta[i];
    const z = meta.z;
    const zClamped = Math.max(-halfL, Math.min(halfL, z));
    const u = (zClamped + halfL) / L;

    const frontTaper = 1 - Math.pow(Math.max(0, (-halfL + 0.38 - zClamped) / 0.38), 2) * 0.10;
    const rearTaper = 1 - Math.pow(Math.max(0, (zClamped - (halfL - 0.30)) / 0.30), 2) * 0.07;

    const fDist = Math.abs(zClamped - frontWheelZ);
    const rDist = Math.abs(zClamped - rearWheelZ);
    const fFlare = fDist < 0.48 ? Math.cos((fDist / 0.48) * Math.PI * 0.5) * 0.042 : 0;
    const rFlare = rDist < 0.50 ? Math.cos((rDist / 0.50) * Math.PI * 0.5) * 0.055 : 0;

    const wMax = halfW * (frontTaper * rearTaper) + fFlare + rFlare;

    let archLift = 0;
    let inWheelZone = false;
    if (meta.capScale === 1.0) {
      if (fDist < archRadius) {
        archLift = Math.sqrt(Math.max(0, archRadius * archRadius - fDist * fDist));
        inWheelZone = true;
      } else if (rDist < archRadius) {
        archLift = Math.sqrt(Math.max(0, archRadius * archRadius - rDist * rDist));
        inWheelZone = true;
      }
    }

    let beltY = 0.85;
    let centerY = 0.89;
    if (bt === 'charger') {
      const noseDrop = smoothstep(-halfL + 0.45, -halfL, zClamped) * 0.06;
      beltY = 0.86 - noseDrop + smoothstep(0.0, halfL * 0.7, zClamped) * 0.04;
      centerY = beltY + 0.045;
    } else if (bt === 'supra' || bt === 'rx7' || bt === 's2000') {
      const noseDrop = smoothstep(-halfL * 0.24, -halfL, zClamped) * 0.19;
      const rearKick = smoothstep(halfL * 0.35, halfL - 0.12, zClamped) * 0.05;
      beltY = 0.82 - noseDrop + rearKick;
      centerY = beltY + 0.05;
    } else {
      const noseDrop = smoothstep(-halfL * 0.32, -halfL, zClamped) * 0.15;
      const rearRise = smoothstep(-halfL * 0.10, halfL * 0.82, zClamped) * 0.05;
      beltY = 0.84 - noseDrop + rearRise;
      centerY = beltY + 0.042;
    }

    const botY = (i <= 2) ? 0.22 : (i >= N - 3 ? 0.24 : 0.19);
    const wUse = wMax;
    const archY = inWheelZone ? Math.min(beltY - 0.05, wheelY + archLift) : botY;

    const innerWellX = inWheelZone ? wUse * 0.56 : wUse * 0.88;
    const innerWellY = inWheelZone ? wheelY + archLift * 0.72 : botY + 0.02;

    const midSideY = Math.max(archY + 0.03, botY + (beltY - botY) * 0.50);
    const shoulderY = beltY;
    const deckEdgeY = beltY + 0.015;
    const hoodTopY = centerY;

    const rawSection = [
      { x: 0,              y: botY + 0.02,   v: 0.01 },
      { x: -innerWellX,    y: innerWellY,    v: 0.03 },
      { x: -wUse * 0.94,   y: archY,         v: 0.05 },
      { x: -wUse * 0.99,   y: midSideY,      v: 0.19 },
      { x: -wUse * 0.96,   y: shoulderY,     v: 0.35 },
      { x: -wUse * 0.82,   y: deckEdgeY,     v: 0.38 },
      { x: -wUse * 0.42,   y: hoodTopY - 0.006, v: 0.44 },
      { x: -wUse * 0.15,   y: hoodTopY - 0.001, v: 0.48 },
      { x: 0,              y: hoodTopY,      v: 0.50 },
      { x: wUse * 0.15,    y: hoodTopY - 0.001, v: 0.52 },
      { x: wUse * 0.42,    y: hoodTopY - 0.006, v: 0.56 },
      { x: wUse * 0.82,    y: deckEdgeY,     v: 0.62 },
      { x: wUse * 0.96,    y: shoulderY,     v: 0.65 },
      { x: wUse * 0.99,    y: midSideY,      v: 0.81 },
      { x: wUse * 0.94,    y: archY,         v: 0.95 },
      { x: innerWellX,     y: innerWellY,    v: 0.97 },
      { x: 0,              y: botY + 0.02,   v: 0.99 },
    ];

    for (let j = 0; j < M; j++) {
      const rpt = rawSection[j];
      const cs = meta.capScale;
      const px = rpt.x * cs;
      const py = cs < 1.0 ? meta.capCenterY + (rpt.y - meta.capCenterY) * cs : rpt.y;
      positions.push(px, py, z);

      if (i <= 2) {
        // UV Frontal (0..1 de esq->dir e baixo->cima)
        uvs.push(
          Math.max(0, Math.min(1, px / (W * 0.92) + 0.5)),
          Math.max(0, Math.min(1, (py - 0.21) / 0.52))
        );
      } else if (i >= N - 3) {
        // UV Traseiro (0..1 de esq->dir e baixo->cima)
        uvs.push(
          Math.max(0, Math.min(1, px / (W * 0.92) + 0.5)),
          Math.max(0, Math.min(1, (py - 0.23) / 0.64))
        );
      } else {
        uvs.push(u, 1 - rpt.v);
      }
    }
  }

  const bodyIndices = [];
  const frontIndices = [];
  const rearIndices = [];
  const wellIndices = [];

  for (let i = 0; i < N - 1; i++) {
    for (let j = 0; j < M - 1; j++) {
      const a = i * M + j;
      const b = (i + 1) * M + j;
      const c = (i + 1) * M + (j + 1);
      const d = i * M + (j + 1);

      let target = bodyIndices;
      if (i <= 1) target = frontIndices;
      else if (i >= N - 3) target = rearIndices;
      else if (j <= 1 || j >= M - 3) target = wellIndices;

      target.push(a, b, d, b, c, d);
    }
  }

  const allIndices = [...bodyIndices, ...frontIndices, ...rearIndices, ...wellIndices];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(allIndices);

  let offset = 0;
  geo.addGroup(offset, bodyIndices.length, 0); offset += bodyIndices.length;
  geo.addGroup(offset, frontIndices.length, 1); offset += frontIndices.length;
  geo.addGroup(offset, rearIndices.length, 2); offset += rearIndices.length;
  geo.addGroup(offset, wellIndices.length, 3);

  geo.computeVertexNormals();
  return geo;
}

/**
 * Gera a Estufa Contínua (Para-brisa + Janelas Laterais + Pilares A/B/C + Teto + Vigia Traseiro)
 * com 18 estações longitudinais e curvatura transversal real (tumblehome).
 * Como a base da estufa assenta exatamente dentro da linha de cintura da carroceria,
 * não existem frestas nem pilares soltos!
 */
function buildRealisticCabinGeometry(carDef) {
  const { length: L, width: W } = carDef.dimensions;
  const halfL = L * 0.5;
  const halfW = W * 0.5;
  const bt = carDef.bodyType;

  // Define a curva de teto realista (altura total ~1.34m e largura bem proporcionada)
  let zStart = -halfL * 0.28;
  let zPeak1 = -halfL * 0.02;
  let zPeak2 = halfL * 0.34;
  let zEnd   = halfL * 0.72;
  let yRoof  = 1.33;

  if (bt === 'charger') {
    zStart = -halfL * 0.18;
    zPeak1 = halfL * 0.06;
    zPeak2 = halfL * 0.44;
    zEnd   = halfL * 0.84;
    yRoof  = 1.33;
  } else if (bt === 'supra' || bt === 'rx7') {
    zStart = -halfL * 0.26;
    zPeak1 = halfL * 0.02;
    zPeak2 = halfL * 0.30;
    zEnd   = halfL * 0.78;
    yRoof  = 1.26;
  }

  const NZ = 24;
  const M = 11;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < NZ; i++) {
    const u = i / (NZ - 1);
    const z = zStart + u * (zEnd - zStart);

    // Curva longitudinal suave do perfil da cabine (subida do para-brisa, teto abaulado e caída suave do vigia)
    let tH = 1.0;
    if (z < zPeak1) {
      tH = smoothstep(zStart, zPeak1, z);
    } else if (z > zPeak2) {
      tH = 1.0 - smoothstep(zPeak2, zEnd, z);
    }
    const roofArc = Math.sin(u * Math.PI) * 0.025;

    const baseLineY = 0.81 + ((z - zStart) / (zEnd - zStart)) * 0.04;
    const topY = baseLineY + tH * (yRoof - baseLineY) + roofArc;

    // Afunilamento transversal realista (Tumblehome ~15° apenas)
    const endNarrow = 1.0 - Math.pow(Math.abs(u - 0.5) * 2, 2.4) * 0.08;
    const wBase = halfW * 0.85 * endNarrow;
    const wTop = halfW * 0.71 * endNarrow;
    const midX = wBase * 0.45 + wTop * 0.55;
    const midY = baseLineY + (topY - baseLineY) * 0.56;
    const crown = 0.030 * tH;

    const pts = [
      { x: -wBase,       y: baseLineY - 0.02, v: 0.00 },
      { x: -midX,        y: midY,             v: 0.12 },
      { x: -wTop,        y: topY,             v: 0.24 },
      { x: -wTop * 0.70, y: topY + crown * 0.5, v: 0.32 },
      { x: -wTop * 0.35, y: topY + crown * 0.85, v: 0.41 },
      { x: 0,            y: topY + crown,     v: 0.50 },
      { x: wTop * 0.35,  y: topY + crown * 0.85, v: 0.59 },
      { x: wTop * 0.70,  y: topY + crown * 0.5, v: 0.68 },
      { x: wTop,         y: topY,             v: 0.76 },
      { x: midX,         y: midY,             v: 0.88 },
      { x: wBase,        y: baseLineY - 0.02, v: 1.00 },
    ];

    for (let j = 0; j < M; j++) {
      positions.push(pts[j].x, pts[j].y, z);
      uvs.push(u, 1 - pts[j].v);
    }
  }

  for (let i = 0; i < NZ - 1; i++) {
    for (let j = 0; j < M - 1; j++) {
      const a = i * M + j;
      const b = (i + 1) * M + j;
      const c = (i + 1) * M + (j + 1);
      const d = i * M + (j + 1);
      indices.push(a, b, d, b, c, d);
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
 * Gera lâmina de aerofólio real com perfil de asa aerodinâmica curvado!
 */
function buildAirfoilWingGeometry(span, chord = 0.28) {
  const s = new THREE.Shape();
  // Perfil NACA invertido gerando downforce
  s.moveTo(-chord * 0.5, 0.0);
  s.quadraticCurveTo(-chord * 0.2, 0.035, chord * 0.5, 0.025);
  s.quadraticCurveTo(0.0, -0.022, -chord * 0.5, 0.0);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: span,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geo.translate(0, 0, -span * 0.5);
  geo.rotateY(Math.PI / 2); // Alinha comprimento da asa ao eixo X do carro
  geo.computeVertexNormals();
  return geo;
}

/**
 * Roda JDM esportiva nível GT4/NFSU2: pneu LatheGeometry arredondado, aro prata polido/cor escolhida,
 * 6 raios côncavos nítidos, disco de freio metálico e pinça Brembo dourada!
 */
function createRealisticWheel(rimColorHex, isLeft = true, radius = 0.34, width = 0.28) {
  const wheelGroup = new THREE.Group();

  const hw = width * 0.5;
  const rRim = radius * 0.72;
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
  wheelGroup.add(new THREE.Mesh(
    tireGeo,
    new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: 0.75, metalness: 0.08 })
  ));

  const rimMat = new THREE.MeshPhysicalMaterial({
    color: rimColorHex,
    roughness: 0.16,
    metalness: 0.88,
    clearcoat: 0.85,
  });
  const sideSign = isLeft ? -1 : 1;

  const lip = new THREE.Mesh(new THREE.TorusGeometry(rRim, 0.024, 10, 28), rimMat);
  lip.rotation.y = Math.PI / 2;
  lip.position.x = sideSign * (hw * 0.86);
  wheelGroup.add(lip);

  const barrelGeo = new THREE.CylinderGeometry(rRim * 0.98, rRim * 0.98, width * 0.82, 24);
  barrelGeo.rotateZ(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(barrelGeo, new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.5, metalness: 0.6 })));

  const discGeo = new THREE.CylinderGeometry(rRim * 0.82, rRim * 0.82, 0.032, 22);
  discGeo.rotateZ(Math.PI / 2);
  const discMesh = new THREE.Mesh(
    discGeo,
    new THREE.MeshStandardMaterial({ color: 0xc2ccd8, roughness: 0.25, metalness: 0.92 })
  );
  discMesh.position.x = sideSign * 0.02;
  wheelGroup.add(discMesh);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, rRim * 0.40, rRim * 0.25),
    new THREE.MeshPhysicalMaterial({ color: 0xe0a21c, roughness: 0.20, metalness: 0.75, clearcoat: 0.9 })
  );
  caliper.position.set(sideSign * 0.04, rRim * 0.36, -rRim * 0.36);
  wheelGroup.add(caliper);

  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const spokeGroup = new THREE.Group();
    spokeGroup.rotation.x = angle;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.034, rRim * 0.94, 0.050), rimMat);
    spoke.position.set(sideSign * (hw * 0.78), rRim * 0.46, 0);
    spoke.rotation.z = sideSign * -0.16;
    spokeGroup.add(spoke);
    wheelGroup.add(spokeGroup);
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(rRim * 0.24, rRim * 0.24, 0.05, 14), rimMat);
  hub.rotation.z = Math.PI / 2;
  hub.position.x = sideSign * (hw * 0.68);
  wheelGroup.add(hub);

  return wheelGroup;
}

/**
 * Constrói o modelo 3D completo nível PS2/NFS Underground 2 do carro!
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

  // Texturas & Materiais PBR
  const bodyTex = createBodyAtlasTexture(carDef, paintHex, livery);
  const frontTex = createFrontFaceTextures(carDef, paintHex, livery);
  const rearTex = createRearFaceTextures(carDef, paintHex, livery);

  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    map: bodyTex,
    roughness: 0.14,
    metalness: 0.68,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
  });

  const frontFaceMat = new THREE.MeshPhysicalMaterial({
    map: frontTex.map,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: frontTex.emissiveMap,
    emissiveIntensity: 2.2,
    roughness: 0.18,
    metalness: 0.60,
    clearcoat: 0.9,
  });

  const rearFaceMat = new THREE.MeshPhysicalMaterial({
    map: rearTex.map,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: rearTex.emissiveMap,
    emissiveIntensity: 2.4,
    roughness: 0.18,
    metalness: 0.60,
    clearcoat: 0.9,
  });

  const wellMat = new THREE.MeshStandardMaterial({
    color: 0x07080c,
    roughness: 0.92,
    metalness: 0.05,
  });

  const solidPaintMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    roughness: 0.14,
    metalness: 0.68,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: getCarbonTexture(),
    color: 0x202530,
    roughness: 0.25,
    metalness: 0.45,
    clearcoat: 0.75,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef4fc,
    roughness: 0.06,
    metalness: 0.98,
  });

  const blackTrimMat = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.6 });

  // 1. Carroceria Principal Contínua (4 grupos: Lataria, Frente, Traseira, Caixas de Roda)
  const chassisGeo = buildRealisticCarBodyGeometry(carDef);
  const chassisMesh = new THREE.Mesh(chassisGeo, [bodyPaintMat, frontFaceMat, rearFaceMat, wellMat]);
  chassisMesh.castShadow = isPlayer;
  chassisMesh.receiveShadow = true;
  bodyTilt.add(chassisMesh);

  // 2. Interior Real (Bancos Concha, Painel iluminado e Volante)
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x161a24, roughness: 0.7 });
  const seatBlueMat = new THREE.MeshStandardMaterial({ color: 0x0055cc, roughness: 0.5 });
  for (const sx of [-0.32, 0.32]) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.10), seatMat);
    back.position.set(sx, 0.88, 0.28);
    back.rotation.x = 0.22;
    bodyTilt.add(back);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.16, 0.09), seatBlueMat);
    head.position.set(sx, 1.13, 0.33);
    bodyTilt.add(head);
  }
  const dash = new THREE.Mesh(new THREE.BoxGeometry(W * 0.64, 0.16, 0.30), blackTrimMat);
  dash.position.set(0, 0.88, -0.28);
  bodyTilt.add(dash);

  const gauge = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.07, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x00ccff })
  );
  gauge.position.set(-0.32, 0.92, -0.14);
  bodyTilt.add(gauge);

  const wheelSteer = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 8, 16), blackTrimMat);
  wheelSteer.position.set(-0.32, 0.92, -0.05);
  wheelSteer.rotation.x = -0.35;
  bodyTilt.add(wheelSteer);

  // 3. Cabine / Estufa Contínua (Pilares + Teto + Vidros em uma única geometria lisa!)
  if (carDef.bodyType === 's2000') {
    const ws = new THREE.Mesh(
      new THREE.BoxGeometry(W * 0.72, 0.40, 0.045),
      new THREE.MeshPhysicalMaterial({ color: 0x08101a, roughness: 0.04, clearcoat: 1.0, transparent: true, opacity: 0.72 })
    );
    ws.position.set(0, 0.98, -0.34);
    ws.rotation.x = 0.56;
    bodyTilt.add(ws);

    for (const sx of [-1, 1]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 16, Math.PI), chromeMat);
      hoop.position.set(sx * 0.32, 0.95, 0.68);
      bodyTilt.add(hoop);
    }
  } else {
    const cabTex = createCabinAtlasTextures(carDef, paintHex, livery);
    const cabinMat = new THREE.MeshPhysicalMaterial({
      map: cabTex.map,
      alphaMap: cabTex.alphaMap,
      roughnessMap: cabTex.roughnessMap,
      transparent: true,
      roughness: 1.0,
      metalness: 0.48,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      side: THREE.DoubleSide,
    });
    const cabinMesh = new THREE.Mesh(buildRealisticCabinGeometry(carDef), cabinMat);
    cabinMesh.castShadow = isPlayer;
    bodyTilt.add(cabinMesh);
  }

  // 4. Supercharger (Blower) cromado V8 realista com 3 borboletas de admissão (Dodge Charger R/T 1970)
  if (carDef.bodyType === 'charger') {
    const blowerGroup = new THREE.Group();
    blowerGroup.position.set(0, 0.88, -L * 0.22);

    const caseBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.58), chromeMat);
    caseBody.position.y = 0.06;
    blowerGroup.add(caseBody);

    // Polia frontal + correia
    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14), blackTrimMat);
    pulley.rotation.x = Math.PI / 2;
    pulley.position.set(0, 0.06, -0.31);
    blowerGroup.add(pulley);

    // Bug-catcher scoop cromado + 3 borboletas vermelhas
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.34), chromeMat);
    scoop.position.set(0, 0.19, -0.02);
    blowerGroup.add(scoop);

    const valveMat = new THREE.MeshPhysicalMaterial({ color: 0xd91122, roughness: 0.2, metalness: 0.6, clearcoat: 0.8 });
    for (const bx of [-0.10, 0, 0.10]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.06, 12), valveMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(bx, 0.19, -0.20);
      blowerGroup.add(barrel);
    }
    bodyTilt.add(blowerGroup);
  }

  // 5. Retrovisores aerodinâmicos
  for (const sx of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.04), blackTrimMat);
    stalk.position.set(sx * (halfW * 0.85), 0.86, -L * 0.13);
    bodyTilt.add(stalk);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.10), solidPaintMat);
    mirror.position.set(sx * (halfW * 0.92), 0.88, -L * 0.13);
    mirror.rotation.y = sx * -0.18;
    bodyTilt.add(mirror);
  }

  // 6. Aerofólio com perfil aerodinâmico real
  if (spoiler !== 'none') {
    const spGroup = new THREE.Group();
    const rearZ = halfL - 0.18;
    const deckY = 0.88;
    if (spoiler === 'gt') {
      const wing = new THREE.Mesh(buildAirfoilWingGeometry(W * 0.94, 0.28), carbonMat);
      wing.position.set(0, deckY + 0.32, rearZ);
      spGroup.add(wing);

      for (const sx of [-0.46, 0.46]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.16), solidPaintMat);
        strut.position.set(sx, deckY + 0.16, rearZ);
        strut.rotation.x = -0.15;
        spGroup.add(strut);
      }
      for (const sx of [-W * 0.47, W * 0.47]) {
        const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.32), solidPaintMat);
        endplate.position.set(sx, deckY + 0.32, rearZ);
        spGroup.add(endplate);
      }
    } else if (spoiler === 'double') {
      for (const dy of [0.18, 0.35]) {
        const wing = new THREE.Mesh(buildAirfoilWingGeometry(W * 0.92, 0.22), carbonMat);
        wing.position.set(0, deckY + dy, rearZ);
        spGroup.add(wing);
      }
      for (const sx of [-0.50, 0.50]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.14), solidPaintMat);
        strut.position.set(sx, deckY + 0.18, rearZ);
        spGroup.add(strut);
      }
    } else if (spoiler === 'lip') {
      const lip = new THREE.Mesh(buildAirfoilWingGeometry(W * 0.86, 0.18), carbonMat);
      lip.position.set(0, deckY + 0.04, rearZ + 0.06);
      spGroup.add(lip);
    }
    bodyTilt.add(spGroup);
  }

  // 7. Luzes de Freio Dinâmicas (aumentam emissiveIntensity ao frear!) + Farol SpotLight no asfalto
  const brakeLightMats = [rearFaceMat];

  const beamPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 2.5, 17),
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
  beamPlane.position.set(0, 0.052, -halfL - 8.5);
  root.add(beamPlane);

  if (isPlayer) {
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, 0.4, -26);
    root.add(spotTarget);

    const headSpot = new THREE.SpotLight(0xdaf0ff, 26, 62, Math.PI * 0.24, 0.55, 1.35);
    headSpot.position.set(0, 0.80, -halfL - 0.1);
    headSpot.target = spotTarget;
    root.add(headSpot);
  }

  // 8. Escapamento titânio azulado + Chamas Nitro + Backfire
  const nitroFlames = [];
  const backfireFlames = [];
  const exhaustPositions = carDef.bodyType === 'charger' || carDef.bodyType === 's2000'
    ? [-0.48, 0.48]
    : [0.46]; // Ponteira grossa JDM estilo Skyline R34!

  const burntTipMat = new THREE.MeshPhysicalMaterial({
    color: 0x6ea4f2,
    roughness: 0.14,
    metalness: 0.96,
    clearcoat: 0.8,
  });

  for (const ex of exhaustPositions) {
    const radiusPipe = exhaustPositions.length === 1 ? 0.075 : 0.060;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(radiusPipe, radiusPipe + 0.01, 0.22, 16, 1, true), burntTipMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.23, halfL + 0.02);
    bodyTilt.add(pipe);

    const flameGroup = new THREE.Group();
    const outerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.15, 1.65, 10),
      new THREE.MeshBasicMaterial({
        color: 0x00b8ff, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    outerCone.rotation.x = Math.PI / 2;
    outerCone.position.z = 0.82;
    flameGroup.add(outerCone);

    const innerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 1.0, 8),
      new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.98,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    innerCone.rotation.x = Math.PI / 2;
    innerCone.position.z = 0.50;
    flameGroup.add(innerCone);

    flameGroup.position.set(ex, 0.23, halfL + 0.12);
    flameGroup.visible = false;
    bodyTilt.add(flameGroup);
    nitroFlames.push(flameGroup);

    const bf = new THREE.Mesh(
      new THREE.ConeGeometry(0.15, 0.85, 8),
      new THREE.MeshBasicMaterial({
        color: 0xff7711, transparent: true, opacity: 0.95,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    bf.rotation.x = Math.PI / 2;
    bf.position.set(ex, 0.23, halfL + 0.50);
    bf.visible = false;
    bodyTilt.add(bf);
    backfireFlames.push(bf);
  }

  // 9. Sombra de contato + Neon Underglow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.44, L * 1.20),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(), transparent: true, opacity: 0.90, depthWrite: false,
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
    opacity: neonEnabled ? 0.86 : 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const underglowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 2.20, L * 1.48),
    underglowMat
  );
  underglowPlane.rotation.x = -Math.PI / 2;
  underglowPlane.position.y = 0.045;
  root.add(underglowPlane);

  const neonLight = new THREE.PointLight(neonDef.hex, neonEnabled ? 4.2 : 0, 11, 1.6);
  neonLight.position.set(0, 0.42, 0);
  root.add(neonLight);

  // 10. 4 Rodas JDM Reais (alinhadas exatamente dentro dos arcos circulares 3D!)
  const frontWheelZ = -L * 0.305;
  const rearWheelZ = L * 0.305;
  const wheelY = 0.34;
  const wheelX = W * 0.455;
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
    const wMesh = createRealisticWheel(rimHex, isLeft, 0.34, 0.28);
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
      const intensity = braking ? 4.8 : 2.1;
      for (const m of brakeLightMats) {
        m.emissiveIntensity = intensity;
      }
    },
    updateWheels(steerAngle, speedMs, dt) {
      for (const p of frontPivots) p.rotation.y = steerAngle * 0.52;
      const dRot = (speedMs / 0.34) * dt;
      for (const w of spinMeshes) w.rotation.x -= dRot;
    },
  };
}

/**
 * Viatura Policial nível PS2/NFSU2 com arcos de roda reais, faixas POLICE e giroflex HDR
 */
export function buildPoliceCarMesh() {
  const root = new THREE.Group();
  const policeDef = {
    bodyType: 'skyline',
    dimensions: { length: 4.78, width: 1.88, height: 1.35 },
    defaults: { accent: '#ffffff' },
  };
  const L = 4.78, W = 1.88;

  const frontTex = createFrontFaceTextures(policeDef, '#0b0e15', 'clean');
  const rearTex = createRearFaceTextures(policeDef, '#0b0e15', 'clean');
  const cabTex = createCabinAtlasTextures(policeDef, '#eef2f8', 'clean');

  const blackMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0e15, roughness: 0.16, metalness: 0.65, clearcoat: 1.0 });
  const frontMat = new THREE.MeshPhysicalMaterial({ map: frontTex.map, emissive: 0xffffff, emissiveMap: frontTex.emissiveMap, emissiveIntensity: 2.0, roughness: 0.2, clearcoat: 0.9 });
  const rearMat = new THREE.MeshPhysicalMaterial({ map: rearTex.map, emissive: 0xffffff, emissiveMap: rearTex.emissiveMap, emissiveIntensity: 2.2, roughness: 0.2, clearcoat: 0.9 });
  const wellMat = new THREE.MeshStandardMaterial({ color: 0x07080c, roughness: 0.9 });
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xeef2f8, roughness: 0.18, metalness: 0.35, clearcoat: 0.9 });

  root.add(new THREE.Mesh(buildRealisticCarBodyGeometry(policeDef), [blackMat, frontMat, rearMat, wellMat]));

  const cabMat = new THREE.MeshPhysicalMaterial({
    map: cabTex.map, alphaMap: cabTex.alphaMap, roughnessMap: cabTex.roughnessMap,
    transparent: true, roughness: 1.0, metalness: 0.45, clearcoat: 1.0, side: THREE.DoubleSide,
  });
  root.add(new THREE.Mesh(buildRealisticCabinGeometry(policeDef), cabMat));

  // Portas brancas
  const doors = new THREE.Mesh(new THREE.BoxGeometry(W * 0.96, 0.46, L * 0.34), whiteMat);
  doors.position.set(0, 0.56, 0.04);
  root.add(doors);

  const bullbar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.26, 0.12), blackMat);
  bullbar.position.set(0, 0.45, -L * 0.5 - 0.02);
  root.add(bullbar);

  const barY = 1.40;
  const redMat = new THREE.MeshStandardMaterial({ color: 0xff1122, emissive: 0xff1122, emissiveIntensity: 5.0 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x0088ff, emissive: 0x0088ff, emissiveIntensity: 5.0 });

  const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.11, 0.18), redMat);
  redLamp.position.set(-0.24, barY, 0.20);
  root.add(redLamp);

  const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.11, 0.18), blueMat);
  blueLamp.position.set(0.24, barY, 0.20);
  root.add(blueLamp);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.42, L * 1.18),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.85, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.032;
  root.add(shadow);

  const wheels = [];
  for (const [x, z, isLeft] of [[-W * 0.455, -L * 0.305, true], [W * 0.455, -L * 0.305, false], [-W * 0.455, L * 0.305, true], [W * 0.455, L * 0.305, false]]) {
    const w = createRealisticWheel('#20242c', isLeft, 0.34, 0.26);
    w.position.set(x, 0.34, z);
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
 * Carros de trânsito NPC nível PS2/GT4 com texturas frontal/traseira e vidros reais
 */
const TRAFFIC_COLORS = ['#2a3b4e', '#5c2228', '#224436', '#5d6470', '#826a36', '#382d56', '#9aa4b2', '#6b2824'];
export function buildTrafficCarMesh(variant = 0) {
  const root = new THREE.Group();
  const isSuv = variant % 3 === 0;
  const L = isSuv ? 4.55 : 4.32;
  const W = isSuv ? 1.86 : 1.78;
  const tDef = {
    bodyType: isSuv ? 'charger' : 'skyline',
    dimensions: { length: L, width: W, height: 1.32 },
    defaults: { accent: '#ffffff' },
  };

  const col = TRAFFIC_COLORS[variant % TRAFFIC_COLORS.length];
  const frontTex = createFrontFaceTextures(tDef, col, 'clean');
  const rearTex = createRearFaceTextures(tDef, col, 'clean');
  const cabTex = createCabinAtlasTextures(tDef, col, 'clean');

  const bodyMat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.20, metalness: 0.58, clearcoat: 0.85 });
  const frontMat = new THREE.MeshPhysicalMaterial({ map: frontTex.map, emissive: 0xffffff, emissiveMap: frontTex.emissiveMap, emissiveIntensity: 1.8, roughness: 0.22, clearcoat: 0.8 });
  const rearMat = new THREE.MeshPhysicalMaterial({ map: rearTex.map, emissive: 0xffffff, emissiveMap: rearTex.emissiveMap, emissiveIntensity: 1.8, roughness: 0.22, clearcoat: 0.8 });
  const wellMat = new THREE.MeshStandardMaterial({ color: 0x07080c, roughness: 0.9 });

  root.add(new THREE.Mesh(buildRealisticCarBodyGeometry(tDef), [bodyMat, frontMat, rearMat, wellMat]));

  const cabMat = new THREE.MeshPhysicalMaterial({
    map: cabTex.map, alphaMap: cabTex.alphaMap, roughnessMap: cabTex.roughnessMap,
    transparent: true, roughness: 1.0, metalness: 0.45, clearcoat: 0.95, side: THREE.DoubleSide,
  });
  const cabin = new THREE.Mesh(buildRealisticCabinGeometry(tDef), cabMat);
  if (isSuv) cabin.scale.set(1, 1.12, 1.10);
  root.add(cabin);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.4, L * 1.18),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.78, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.032;
  root.add(shadow);

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.82 });
  const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-W * 0.45, -L * 0.305], [W * 0.45, -L * 0.305], [-W * 0.45, L * 0.305], [W * 0.45, L * 0.305]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.33, z);
    root.add(w);
  }

  return { root, length: L, width: W };
}
