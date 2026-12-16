import * as THREE from '../vendor/three/three.module.min.js';

/**
 * Gera um Environment Map PBR noturno (PMREM) com luzes de cidade neon,
 * postes quentes e céu estrelado para criar reflexos automotivos realistas
 * na pintura envernizada (clearcoat), vidros e poças de asfalto molhado.
 */
export function createNightEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x060b18);

  // Domo gradiente noturno com horizonte neon (azul elétrico + roxo + âmbar)
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.00, '#040814');
  g.addColorStop(0.32, '#0c1b3a');
  g.addColorStop(0.47, '#224488');
  g.addColorStop(0.51, '#58c4ff'); // Linha do horizonte brilhante para reflexos na lataria!
  g.addColorStop(0.55, '#2b1846');
  g.addColorStop(0.68, '#101524');
  g.addColorStop(1.00, '#05070e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Faixas luminosas simulando postes, placas neon e arranha-céus refletidos no capô
  const lightStrips = [
    { x: 40,  y: 95,  w: 38, h: 10, col: '#ffffff' },
    { x: 115, y: 102, w: 54, h: 12, col: '#00e6ff' },
    { x: 205, y: 92,  w: 42, h: 10, col: '#ff44bb' },
    { x: 280, y: 100, w: 60, h: 12, col: '#ffd28a' },
    { x: 375, y: 94,  w: 48, h: 10, col: '#55ddff' },
    { x: 455, y: 104, w: 36, h: 10, col: '#ffffff' },
    // Luzes superiores suaves (refletem no teto e capô!)
    { x: 80,  y: 42,  w: 95, h: 14, col: '#b8e2ff' },
    { x: 290, y: 38,  w: 110, h: 14, col: '#99ccff' },
  ];

  for (const s of lightStrips) {
    ctx.shadowColor = s.col;
    ctx.shadowBlur = 16;
    ctx.fillStyle = s.col;
    ctx.fillRect(s.x, s.y, s.w, s.h);
  }
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(40, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })
  );
  envScene.add(dome);

  const envRT = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  tex.dispose();
  return envRT.texture;
}
