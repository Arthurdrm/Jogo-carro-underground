import * as THREE from '../vendor/three/three.module.min.js';

/**
 * Gera um Environment Map PBR noturno realista (PMREM) em 1024x512.
 * Simula céu estrelado escuro, névoa urbana realista, contorno de arranha-céus
 * e faixas suaves de iluminação pública (branco-quente de sódio/LED, ciano suave)
 * para produzir reflexos nítidos e naturais na lataria envernizada (clearcoat),
 * para-brisas, vidros de edifícios e poças de asfalto molhado.
 */
export function createNightEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x040710);

  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Céu noturno com gradiente atmosférico realista (sem saturação artificial excessiva)
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.00, '#02040a');
  g.addColorStop(0.28, '#070e1d');
  g.addColorStop(0.45, '#13203d');
  g.addColorStop(0.50, '#223254'); // Brilho sutil do horizonte urbano
  g.addColorStop(0.53, '#171d2c');
  g.addColorStop(0.68, '#0b0e16');
  g.addColorStop(1.00, '#030408');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // Silhueta de arranha-céus no horizonte para reflexos críveis nos vidros e lataria
  ctx.fillStyle = '#070b14';
  for (let x = 0; x < 1024; x += 22) {
    const h = 24 + ((Math.sin(x * 0.17) + 1) * 0.5) * 48;
    ctx.fillRect(x, 256 - h, 18, h);
    // Pontos de janelas quentes no skyline refletido
    ctx.fillStyle = 'rgba(255, 220, 165, 0.55)';
    for (let wy = 256 - h + 6; wy < 250; wy += 8) {
      if ((x + wy) % 3 === 0) ctx.fillRect(x + 3, wy, 4, 3);
      if ((x + wy) % 5 === 0) ctx.fillRect(x + 10, wy, 4, 3);
    }
    ctx.fillStyle = '#070b14';
  }

  // Reflexos de luminárias de rua (softboxes de estúdio automotivo noturno no topo e laterais!)
  const strips = [
    // Softboxes superiores (criam o vinco de reflexo clássico ao longo do capô e teto do Skyline!)
    { x: 140, y: 78, w: 220, h: 16, col: 'rgba(215, 235, 255, 0.92)' },
    { x: 560, y: 72, w: 240, h: 18, col: 'rgba(200, 228, 255, 0.88)' },
    // Pontos de postes no horizonte
    { x: 60,  y: 226, w: 46, h: 10, col: 'rgba(255, 218, 165, 0.9)' },
    { x: 240, y: 222, w: 52, h: 10, col: 'rgba(170, 225, 255, 0.85)' },
    { x: 430, y: 228, w: 48, h: 10, col: 'rgba(255, 210, 150, 0.9)' },
    { x: 640, y: 220, w: 54, h: 10, col: 'rgba(140, 220, 255, 0.85)' },
    { x: 830, y: 226, w: 46, h: 10, col: 'rgba(255, 224, 180, 0.9)' },
  ];

  for (const s of strips) {
    const sg = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, s.col);
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(s.x, s.y - 6, s.w, s.h + 12);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(40, 32, 20),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })
  );
  envScene.add(dome);

  const envRT = pmrem.fromScene(envScene, 0.025);
  pmrem.dispose();
  tex.dispose();
  return envRT.texture;
}
