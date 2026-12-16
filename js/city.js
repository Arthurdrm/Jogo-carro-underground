import * as THREE from '../vendor/three/three.module.min.js';
import { getGlowTexture } from './car-builder.js';

export const CITY_CONFIG = {
  gridStep: 150,
  gridLines: [-375, -225, -75, 75, 225, 375],
  roadWidth: 26,
  sidewalkWidth: 4.5,
  mapHalfSize: 440,
};

// Gera trio PBR para asfalto molhado realista: albedo + roughnessMap (poças espelhadas!) + bumpMap
function createWetAsphaltMaps() {
  const size = 512;
  const diffC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  diffC.width = roughC.width = size;
  diffC.height = roughC.height = size;

  const dctx = diffC.getContext('2d');
  const rctx = roughC.getContext('2d');

  // Albedo escuro molhado
  dctx.fillStyle = '#12161e';
  dctx.fillRect(0, 0, size, size);

  // Roughness base (~0.58 cinza médio = asfalto úmido)
  rctx.fillStyle = 'rgb(148,148,148)';
  rctx.fillRect(0, 0, size, size);

  // Micro-granulação do asfalto
  for (let i = 0; i < 8500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 14 + Math.floor(Math.random() * 24);
    dctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    dctx.fillRect(x, y, 2, 2);

    const rv = 120 + Math.floor(Math.random() * 75);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, y, 2, 2);
  }

  // Poças d'água refletivas (roughness quase 0 = espelho real de chuva!)
  for (let i = 0; i < 20; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 24 + Math.random() * 64;

    const rg = rctx.createRadialGradient(x, y, 4, x, y, r);
    rg.addColorStop(0.0, 'rgb(10,10,10)');   // Poça espelhada!
    rg.addColorStop(0.65, 'rgb(28,28,28)');
    rg.addColorStop(1.0, 'rgba(148,148,148,0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(x, y, r, 0, Math.PI * 2);
    rctx.fill();

    const dg = dctx.createRadialGradient(x, y, 4, x, y, r);
    dg.addColorStop(0.0, 'rgba(12,18,30,0.45)');
    dg.addColorStop(1.0, 'rgba(12,18,30,0)');
    dctx.fillStyle = dg;
    dctx.beginPath();
    dctx.arc(x, y, r, 0, Math.PI * 2);
    dctx.fill();
  }

  const map = new THREE.CanvasTexture(diffC);
  const roughnessMap = new THREE.CanvasTexture(roughC);
  for (const t of [map, roughnessMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(38, 38);
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, roughnessMap };
}

// Textura de avenida com faixas + roughnessMap molhado (poças nas pistas!)
function createWetRoadMaps() {
  const w = 256, h = 512;
  const diffC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  diffC.width = roughC.width = w;
  diffC.height = roughC.height = h;

  const dctx = diffC.getContext('2d');
  const rctx = roughC.getContext('2d');

  dctx.fillStyle = '#141822';
  dctx.fillRect(0, 0, w, h);

  rctx.fillStyle = 'rgb(138,138,138)';
  rctx.fillRect(0, 0, w, h);

  // Rastro de pneus polido (mais liso nas faixas onde carros passam)
  for (const lx of [46, 86, 170, 210]) {
    rctx.fillStyle = 'rgba(65,65,65,0.45)';
    rctx.fillRect(lx - 10, 0, 20, h);
  }

  // Poças de chuva brilhantes espalhadas na avenida
  for (let i = 0; i < 12; i++) {
    const px = 20 + Math.random() * (w - 40);
    const py = Math.random() * h;
    const rx = 14 + Math.random() * 28;
    const ry = 28 + Math.random() * 55;
    const rg = rctx.createRadialGradient(px, py, 2, px, py, ry);
    rg.addColorStop(0.0, 'rgb(8,8,8)');
    rg.addColorStop(0.7, 'rgb(30,30,30)');
    rg.addColorStop(1.0, 'rgba(138,138,138,0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    rctx.fill();
  }

  // Guias laterais brancas + marcas de pista desgastadas realistas
  dctx.fillStyle = 'rgba(215, 228, 245, 0.72)';
  dctx.fillRect(7, 0, 5, h);
  dctx.fillRect(244, 0, 5, h);

  // Linha dupla amarela central
  dctx.fillStyle = '#e8a818';
  dctx.fillRect(122, 0, 4, h);
  dctx.fillRect(130, 0, 4, h);

  // Faixas tracejadas brancas
  dctx.fillStyle = 'rgba(235, 244, 255, 0.62)';
  for (let y = 16; y < h; y += 64) {
    dctx.fillRect(64, y, 4, 34);
    dctx.fillRect(188, y, 4, 34);
  }

  // Textura fina de grãos
  for (let i = 0; i < 1400; i++) {
    const v = 16 + Math.floor(Math.random() * 22);
    dctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.45)`;
    dctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  const map = new THREE.CanvasTexture(diffC);
  const roughnessMap = new THREE.CanvasTexture(roughC);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, roughnessMap };
}

// Fachada arquitetônica realista com vidro refletivo, vitrines no térreo e janelas iluminadas
function createRealisticBuildingMaps(seed, accentHex) {
  const c = document.createElement('canvas');
  const emC = document.createElement('canvas');
  c.width = emC.width = 256;
  c.height = emC.height = 512;
  const ctx = c.getContext('2d');
  const ectx = emC.getContext('2d');

  const baseTones = ['#121826', '#161c2c', '#191b28', '#111b26', '#1a1e28'];
  ctx.fillStyle = baseTones[seed % baseTones.length];
  ctx.fillRect(0, 0, 256, 512);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 256, 512);

  // Pilastras arquitetônicas verticais e lajes horizontais
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 3, 512);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let y = 0; y < 512; y += 24) ctx.fillRect(0, y, 256, 3);

  let s = (seed + 1) * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  const winColors = ['#ffd994', '#a8e4ff', '#ffe8be', '#7ed4ff', '#ffc488', accentHex];
  const cols = 8;
  const rows = 20;
  const padX = 6;
  const padY = 6;
  const w = (256 - padX * (cols + 1)) / cols;
  const h = (512 - padY * (rows + 1)) / rows;

  for (let r = 1; r < rows - 2; r++) {
    const floorLitChance = 0.22 + rand() * 0.45;
    for (let col = 0; col < cols; col++) {
      const wx = padX + col * (w + padX);
      const wy = padY + r * (h + padY);
      if (rand() < floorLitChance) {
        const wc = winColors[Math.floor(rand() * winColors.length)];
        const alpha = 0.55 + rand() * 0.45;
        ctx.fillStyle = wc;
        ctx.globalAlpha = alpha;
        ctx.fillRect(wx, wy, w, h);
        ectx.fillStyle = wc;
        ectx.globalAlpha = alpha * 0.9;
        ectx.fillRect(wx, wy, w, h);
        ctx.globalAlpha = ectx.globalAlpha = 1.0;
      } else {
        ctx.fillStyle = '#070b14';
        ctx.fillRect(wx, wy, w, h);
      }
    }
  }

  // Térreo com vitrines comerciais iluminadas (dá muita vida na altura do carro!)
  ctx.fillStyle = '#0d111a';
  ctx.fillRect(0, 466, 256, 46);
  for (let col = 0; col < 4; col++) {
    const vx = 10 + col * 62;
    const lit = rand() > 0.25;
    if (lit) {
      const vc = col % 2 === 0 ? '#ffe0a8' : accentHex;
      ctx.fillStyle = vc;
      ctx.fillRect(vx, 474, 48, 30);
      ectx.fillStyle = vc;
      ectx.fillRect(vx, 474, 48, 30);
    }
  }

  // Friso neon no topo do arranha-céu
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 3, 256, 7);
  ectx.fillStyle = accentHex;
  ectx.fillRect(0, 3, 256, 7);

  const map = new THREE.CanvasTexture(c);
  const emissiveMap = new THREE.CanvasTexture(emC);
  map.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

function createBillboardTexture(title, subtitle, colorHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#050812';
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);

  const g = ctx.createLinearGradient(0, 0, 512, 192);
  g.addColorStop(0, `${colorHex}44`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(14, 14, 484, 164);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 50px sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = colorHex;
  ctx.shadowBlur = 22;
  ctx.fillText(title, 256, 98);

  ctx.fillStyle = colorHex;
  ctx.font = 'bold 25px monospace';
  ctx.fillText(subtitle, 256, 146);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Constrói uma palmeira estilosa de Bayview / Vice City (tronco curvo + copa tropical)
function createPalmTreeMesh(trunkMat, leafMat) {
  const tree = new THREE.Group();
  const segments = 5;
  let curY = 0;
  let curX = 0;
  for (let i = 0; i < segments; i++) {
    const rTop = 0.20 - i * 0.022;
    const rBot = 0.23 - i * 0.022;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 1.75, 6), trunkMat);
    seg.position.set(curX, curY + 0.85, 0);
    seg.rotation.z = -0.05 * i;
    tree.add(seg);
    curY += 1.65;
    curX += 0.14 * i;
  }

  // 7 folhas arqueadas no topo
  const frondGeo = new THREE.ConeGeometry(0.65, 3.6, 4);
  frondGeo.scale(1, 1, 0.18);
  frondGeo.translate(0, 1.8, 0);
  frondGeo.rotateX(Math.PI * 0.62);

  for (let i = 0; i < 7; i++) {
    const frond = new THREE.Mesh(frondGeo, leafMat);
    frond.position.set(curX, curY, 0);
    frond.rotation.y = (i * Math.PI * 2) / 7;
    tree.add(frond);
  }
  return tree;
}

export function buildNightCity(scene) {
  const cityGroup = new THREE.Group();
  const colliders = [];
  const animatedLights = []; // Luzes de topo de prédio + semáforos
  const glowTex = getGlowTexture();

  // 1. Céu noturno cinematográfico com Lua cheia, nuvens suaves e estrelas
  const skyGeo = new THREE.SphereGeometry(1150, 28, 18);
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 1024;
  skyCanvas.height = 512;
  const sctx = skyCanvas.getContext('2d');
  const sg = sctx.createLinearGradient(0, 0, 0, 512);
  sg.addColorStop(0.00, '#020510');
  sg.addColorStop(0.35, '#070f28');
  sg.addColorStop(0.49, '#16204a');
  sg.addColorStop(0.55, '#2c1e4f'); // Glow urbano roxo/magenta no horizonte (vibe Vice/Bayview!)
  sg.addColorStop(0.62, '#13182a');
  sg.addColorStop(1.00, '#060812');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 1024, 512);

  // Estrelas
  for (let i = 0; i < 480; i++) {
    const sx = Math.random() * 1024;
    const sy = Math.random() * 225;
    const sz = Math.random() < 0.18 ? 2 : 1;
    sctx.fillStyle = `rgba(220,238,255,${0.25 + Math.random() * 0.75})`;
    sctx.fillRect(sx, sy, sz, sz);
  }

  // Nuvens noturnas sutis iluminadas pela cidade
  for (let i = 0; i < 26; i++) {
    const cx = Math.random() * 1024;
    const cy = 150 + Math.random() * 90;
    const rx = 55 + Math.random() * 110;
    const ry = 14 + Math.random() * 26;
    const cg = sctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cg.addColorStop(0, 'rgba(72, 95, 165, 0.22)');
    cg.addColorStop(1, 'rgba(20, 30, 65, 0)');
    sctx.fillStyle = cg;
    sctx.beginPath();
    sctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    sctx.fill();
  }

  // Lua cheia realista com halo
  const moonX = 760, moonY = 128;
  const mg = sctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 64);
  mg.addColorStop(0.0, 'rgba(255,255,255,0.98)');
  mg.addColorStop(0.24, 'rgba(220,238,255,0.85)');
  mg.addColorStop(0.50, 'rgba(130,180,255,0.22)');
  mg.addColorStop(1.0, 'rgba(100,150,255,0)');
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

  // 2. Chão principal (Asfalto molhado PBR com poças espelhadas!)
  const wetAsphalt = createWetAsphaltMaps();
  const groundMat = new THREE.MeshStandardMaterial({
    map: wetAsphalt.map,
    roughnessMap: wetAsphalt.roughnessMap,
    roughness: 0.95, // Multiplicado pelo roughnessMap: poças viram 0.04 (espelho!)
    metalness: 0.32,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  cityGroup.add(ground);

  // 3. Avenidas molhadas com faixas e reflexos de poças
  const { gridLines, roadWidth, sidewalkWidth, mapHalfSize } = CITY_CONFIG;
  const roadLength = mapHalfSize * 2;
  const roadMaps = createWetRoadMaps();

  const nsMap = roadMaps.map.clone();
  const nsRough = roadMaps.roughnessMap.clone();
  nsMap.needsUpdate = nsRough.needsUpdate = true;
  nsMap.repeat.set(1, 24);
  nsRough.repeat.set(1, 24);
  const nsMat = new THREE.MeshStandardMaterial({
    map: nsMap,
    roughnessMap: nsRough,
    roughness: 0.95,
    metalness: 0.35,
  });

  const ewMap = roadMaps.map.clone();
  const ewRough = roadMaps.roughnessMap.clone();
  ewMap.needsUpdate = ewRough.needsUpdate = true;
  ewMap.repeat.set(1, 24);
  ewRough.repeat.set(1, 24);
  const ewMat = new THREE.MeshStandardMaterial({
    map: ewMap,
    roughnessMap: ewRough,
    roughness: 0.95,
    metalness: 0.35,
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

  // Cruzamentos molhados + Faixas de pedestres sutis + Semáforos reais!
  const interMat = new THREE.MeshStandardMaterial({
    color: 0x151a24,
    roughness: 0.22,
    metalness: 0.38,
  });
  const interGeo = new THREE.PlaneGeometry(roadWidth, roadWidth);
  const trafficLightPoleMat = new THREE.MeshStandardMaterial({ color: 0x202632, metalness: 0.8, roughness: 0.35 });
  const tlGreenMat = new THREE.MeshStandardMaterial({ color: 0x00ff77, emissive: 0x00ff77, emissiveIntensity: 3.6 });
  const tlRedMat = new THREE.MeshStandardMaterial({ color: 0xff1e2d, emissive: 0xff1e2d, emissiveIntensity: 3.6 });

  for (let ix = 0; ix < gridLines.length; ix++) {
    for (let iz = 0; iz < gridLines.length; iz++) {
      const gx = gridLines[ix];
      const gz = gridLines[iz];
      const inter = new THREE.Mesh(interGeo, interMat);
      inter.rotation.x = -Math.PI / 2;
      inter.position.set(gx, 0.025, gz);
      inter.receiveShadow = true;
      cityGroup.add(inter);

      // Semáforos nos cruzamentos centrais (economiza draw calls nas bordas)
      if (ix > 0 && ix < gridLines.length - 1 && iz > 0 && iz < gridLines.length - 1) {
        const cornerX = gx + roadWidth * 0.5 + 1.5;
        const cornerZ = gz + roadWidth * 0.5 + 1.5;

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.2, 6), trafficLightPoleMat);
        pole.position.set(cornerX, 3.6, cornerZ);
        cityGroup.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.16, 0.16), trafficLightPoleMat);
        arm.position.set(cornerX - 3.2, 7.0, cornerZ);
        cityGroup.add(arm);

        const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.35), trafficLightPoleMat);
        box.position.set(cornerX - 5.2, 6.7, cornerZ);
        cityGroup.add(box);

        const isPhaseA = (ix + iz) % 2 === 0;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), isPhaseA ? tlGreenMat : tlRedMat);
        lamp.position.set(cornerX - 5.2, isPhaseA ? 6.4 : 7.0, cornerZ + 0.18);
        cityGroup.add(lamp);
      }
    }
  }

  // 4. Quarteirões, Prédios Arquitetônicos PBR, Antenas com luzes piscando e Garagem Central
  const accentPalette = ['#00d8ff', '#ff22aa', '#ff7700', '#00ff88', '#b044ff', '#ffd000'];
  const buildingMaterials = [];
  for (let i = 0; i < 12; i++) {
    const maps = createRealisticBuildingMaps(i, accentPalette[i % accentPalette.length]);
    buildingMaterials.push(new THREE.MeshStandardMaterial({
      map: maps.map,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: maps.emissiveMap,
      emissiveIntensity: 1.15, // Janelas e vitrines ganham glow realista no UnrealBloomPass!
      roughness: 0.32,
      metalness: 0.58,
    }));
  }
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0e131e, roughness: 0.65, metalness: 0.35 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x202736, roughness: 0.52, metalness: 0.25 });
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xff1122, emissive: 0xff1122, emissiveIntensity: 4.5 });

  const billboardSpecs = [
    { title: 'SKYLINE R34', sub: 'TURBO GARAGE • BAYVIEW', col: '#00d8ff' },
    { title: 'UNDERGROUND', sub: 'CORRIDA NOTURNA • NITRO', col: '#ff22aa' },
    { title: 'NOS EXTREME', sub: 'POTÊNCIA MÁXIMA', col: '#00ff66' },
    { title: 'DRIFT KING', sub: 'DESAFIO DAS DOCAS', col: '#ff7700' },
    { title: 'VICE NIGHTS', sub: 'FM 106.4 • FLOWER IN A HURRICANE', col: '#cc44ff' },
  ];
  const billboardMats = billboardSpecs.map(spec => {
    const t = createBillboardTexture(spec.title, spec.sub, spec.col);
    return new THREE.MeshStandardMaterial({
      map: t,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: t,
      emissiveIntensity: 1.55,
      roughness: 0.2,
    });
  });

  const blockClearance = roadWidth * 0.5 + 1.5;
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

      const sw = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.28, bd), sidewalkMat);
      sw.position.set(cx, 0.14, cz);
      sw.receiveShadow = true;
      cityGroup.add(sw);

      // Bloco central: Garagem Skyline Underground!
      const isCenterBlock = Math.abs(cx) < 10 && Math.abs(cz) < 10;
      if (isCenterBlock) {
        const gW = 42, gH = 14, gD = 32;
        const gx = cx;
        const gz = cz - 26;
        const gMat = new THREE.MeshPhysicalMaterial({ color: 0x151b2a, roughness: 0.3, metalness: 0.7, clearcoat: 0.5 });
        const garageBuilding = new THREE.Mesh(new THREE.BoxGeometry(gW, gH, gD), gMat);
        garageBuilding.position.set(gx, gH * 0.5 + 0.28, gz);
        cityGroup.add(garageBuilding);

        const signTex = createBillboardTexture('GARAGEM', 'SKYLINE UNDERGROUND [G]', '#00ff88');
        const signMat = new THREE.MeshStandardMaterial({
          map: signTex,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: signTex,
          emissiveIntensity: 1.8,
        });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(25, 9.2), signMat);
        sign.position.set(gx, gH - 2, gz + gD * 0.5 + 0.22);
        cityGroup.add(sign);

        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(gW + 0.6, 0.55, gD + 0.6),
          new THREE.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x00ff88, emissiveIntensity: 2.8 })
        );
        trim.position.set(gx, gH + 0.4, gz);
        cityGroup.add(trim);

        colliders.push({
          minX: gx - gW * 0.5,
          maxX: gx + gW * 0.5,
          minZ: gz - gD * 0.5,
          maxZ: gz + gD * 0.5,
          type: 'building',
        });
        continue;
      }

      const inset = sidewalkWidth + 2.0;
      const innerW = bw - inset * 2;
      const innerD = bd - inset * 2;
      const subW = innerW / 2;
      const subD = innerD / 2;

      for (let sx = 0; sx < 2; sx++) {
        for (let sz = 0; sz < 2; sz++) {
          const px = (minX + inset) + (sx + 0.5) * subW;
          const pz = (minZ + inset) + (sz + 0.5) * subD;

          const distFromCenter = Math.hypot(px, pz);
          const heightFactor = Math.max(0.38, 1.45 - distFromCenter / 460);
          const bH = (18 + rand() * 64) * heightFactor;
          const bW = subW * (0.76 + rand() * 0.16);
          const bD = subD * (0.76 + rand() * 0.16);

          const bMat = buildingMaterials[Math.floor(rand() * buildingMaterials.length)];
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(bW, bH, bD),
            [bMat, bMat, roofMat, roofMat, bMat, bMat]
          );
          mesh.position.set(px, bH * 0.5 + 0.28, pz);
          cityGroup.add(mesh);

          // Arquitetura escalonada (Setback + Antena de aviação no topo dos arranha-céus!)
          if (bH > 38) {
            const topH = 8 + rand() * 14;
            const topMesh = new THREE.Mesh(
              new THREE.BoxGeometry(bW * 0.65, topH, bD * 0.65),
              [bMat, bMat, roofMat, roofMat, bMat, bMat]
            );
            topMesh.position.set(px, bH + topH * 0.5 + 0.28, pz);
            cityGroup.add(topMesh);

            if (rand() > 0.45) {
              const neonHex = accentPalette[Math.floor(rand() * accentPalette.length)];
              const strip = new THREE.Mesh(
                new THREE.BoxGeometry(bW * 0.67, 0.55, bD * 0.67),
                new THREE.MeshStandardMaterial({ color: neonHex, emissive: neonHex, emissiveIntensity: 3.0 })
              );
              strip.position.set(px, bH + topH + 0.35, pz);
              cityGroup.add(strip);
            }

            // Antena vermelha piscando no topo
            if (bH > 54) {
              const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 12, 6), roofMat);
              mast.position.set(px, bH + topH + 6, pz);
              cityGroup.add(mast);

              const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), beaconMat);
              beacon.position.set(px, bH + topH + 12.2, pz);
              cityGroup.add(beacon);
              animatedLights.push(beacon);
            }
          }

          // Outdoors neon voltados para as avenidas
          if (rand() < 0.20) {
            const bbMat = billboardMats[Math.floor(rand() * billboardMats.length)];
            const bb = new THREE.Mesh(new THREE.PlaneGeometry(17, 6.4), bbMat);
            const faceSide = sz === 0 ? -1 : 1;
            bb.position.set(px, Math.min(bH * 0.55, 15.5), pz + faceSide * (bD * 0.5 + 0.32));
            if (faceSide < 0) bb.rotation.y = Math.PI;
            cityGroup.add(bb);
          }

          colliders.push({
            minX: px - bW * 0.5,
            maxX: px + bW * 0.5,
            minZ: pz - bD * 0.5,
            maxZ: pz + bD * 0.5,
            type: 'building',
          });
        }
      }
    }
  }

  // 5. Postes urbanos realistas (mastro + braço horizontal + luminária HDR!) + Palmeiras de Vice/Bayview!
  const polePositions = [];
  const palmPositions = [];
  for (const gx of gridLines) {
    for (let z = -mapHalfSize + 30; z <= mapHalfSize - 30; z += 48) {
      const nearCross = gridLines.some(gz => Math.abs(z - gz) < roadWidth * 0.78);
      if (nearCross) continue;
      polePositions.push({ x: gx - roadWidth * 0.5 - 1.3, z, side: 1 });
      polePositions.push({ x: gx + roadWidth * 0.5 + 1.3, z, side: -1 });
      // Palmeiras intercaladas nas avenidas principais!
      if (Math.abs(gx) <= 225 && Math.abs(z) % 96 < 48) {
        palmPositions.push({ x: gx - roadWidth * 0.5 - 3.6, z: z + 22, rot: z * 0.1 });
        palmPositions.push({ x: gx + roadWidth * 0.5 + 3.6, z: z - 22, rot: -z * 0.1 });
      }
    }
  }

  const poleGeo = new THREE.CylinderGeometry(0.11, 0.17, 9.6, 8);
  const armGeo = new THREE.BoxGeometry(2.4, 0.14, 0.14);
  const lampGeo = new THREE.BoxGeometry(0.85, 0.16, 0.38);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x242c3c, metalness: 0.85, roughness: 0.32 });
  const warmLampMat = new THREE.MeshStandardMaterial({ color: 0xffd699, emissive: 0xffaa55, emissiveIntensity: 4.2 });
  const cyanLampMat = new THREE.MeshStandardMaterial({ color: 0xbbf4ff, emissive: 0x44ddff, emissiveIntensity: 4.2 });

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, polePositions.length);
  const armInst = new THREE.InstancedMesh(armGeo, poleMat, polePositions.length);
  const warmInst = new THREE.InstancedMesh(lampGeo, warmLampMat, polePositions.length);
  const cyanInst = new THREE.InstancedMesh(lampGeo, cyanLampMat, polePositions.length);

  const dummy = new THREE.Object3D();
  const warmGlowMat = new THREE.SpriteMaterial({
    map: glowTex, color: 0xffb86c, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const cyanGlowMat = new THREE.SpriteMaterial({
    map: glowTex, color: 0x44ddff, transparent: true, opacity: 0.52,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });

  let wIdx = 0, cIdx = 0;
  polePositions.forEach((p, idx) => {
    dummy.position.set(p.x, 4.8, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x + p.side * 1.1, 9.5, p.z);
    dummy.updateMatrix();
    armInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x + p.side * 2.0, 9.38, p.z);
    dummy.updateMatrix();
    const isCyan = Math.abs(p.x) < 160;
    if (isCyan) {
      cyanInst.setMatrixAt(cIdx++, dummy.matrix);
    } else {
      warmInst.setMatrixAt(wIdx++, dummy.matrix);
    }

    const sp = new THREE.Sprite(isCyan ? cyanGlowMat : warmGlowMat);
    sp.position.set(p.x + p.side * 2.0, 9.3, p.z);
    sp.scale.set(4.5, 4.5, 1);
    cityGroup.add(sp);
  });
  warmInst.count = wIdx;
  cyanInst.count = cIdx;
  poleInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  warmInst.instanceMatrix.needsUpdate = true;
  cyanInst.instanceMatrix.needsUpdate = true;
  cityGroup.add(poleInst, armInst, warmInst, cyanInst);

  // Palmeiras de Vice City / Bayview ao longo das calçadas
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2e24, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16422a, roughness: 0.65, metalness: 0.1 });
  for (const pp of palmPositions) {
    const palm = createPalmTreeMesh(trunkMat, leafMat);
    palm.position.set(pp.x, 0.25, pp.z);
    palm.rotation.y = pp.rot;
    cityGroup.add(palm);
  }

  // 6. Guard-rails metálicos com linha neon perimetral
  const wallH = 3.0;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x182030, roughness: 0.4, metalness: 0.65 });
  const neonRailMat = new THREE.MeshStandardMaterial({ color: 0x00d8ff, emissive: 0x00d8ff, emissiveIntensity: 3.0 });
  const wallLen = mapHalfSize * 2 + 8;

  for (const wl of [
    { x: 0, z: -mapHalfSize, w: wallLen, d: 4 },
    { x: 0, z:  mapHalfSize, w: wallLen, d: 4 },
    { x: -mapHalfSize, z: 0, w: 4, d: wallLen },
    { x:  mapHalfSize, z: 0, w: 4, d: wallLen },
  ]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(wl.w, wallH, wl.d), wallMat);
    m.position.set(wl.x, wallH * 0.5, wl.z);
    cityGroup.add(m);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(wl.w, 0.26, wl.d + 0.2), neonRailMat);
    rail.position.set(wl.x, wallH + 0.12, wl.z);
    cityGroup.add(rail);
  }

  // 7. Marcador da Garagem no mundo aberto
  const garageSpotPos = new THREE.Vector3(0, 0, 12);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x00ff88,
    emissive: 0x00ff88,
    emissiveIntensity: 2.5,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
  });
  const garageRing = new THREE.Mesh(new THREE.RingGeometry(4.5, 5.6, 32), ringMat);
  garageRing.rotation.x = -Math.PI / 2;
  garageRing.position.set(garageSpotPos.x, 0.08, garageSpotPos.z);
  cityGroup.add(garageRing);

  const garagePillar = new THREE.Mesh(
    new THREE.CylinderGeometry(4.8, 4.8, 18, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x00ff88,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  garagePillar.position.set(garageSpotPos.x, 9, garageSpotPos.z);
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
      const blink = Math.sin(time * 3.8) > 0.2;
      beaconMat.emissiveIntensity = blink ? 5.2 : 0.2;
    },
  };
}
