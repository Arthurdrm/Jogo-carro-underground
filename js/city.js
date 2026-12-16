import * as THREE from '../vendor/three/three.module.min.js';
import { getGlowTexture } from './car-builder.js';

export const CITY_CONFIG = {
  gridStep: 150,          // Distância entre centros das avenidas
  gridLines: [-375, -225, -75, 75, 225, 375], // 6 avenidas N-S e 6 L-O
  roadWidth: 26,          // Largura total da avenida (espaçosa para drift e ultrapassagem!)
  sidewalkWidth: 4.5,     // Calçada de cada lado
  mapHalfSize: 440,       // Limite do anel viário perimetral
};

// Gera textura de asfalto molhado noturno com marcas de pista
function createAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Base cinza bem escuro molhado
  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, 512, 512);

  // Ruído de granulação do asfalto
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 16 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Poças sutis brilhantes (efeito pista úmida NFSU2)
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 20 + Math.random() * 55;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(65,95,140,0.16)');
    g.addColorStop(1, 'rgba(20,25,35,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Gera textura de faixa de avenida (linha dupla amarela + faixas tracejadas brancas)
function createRoadStripeTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#161a24';
  ctx.fillRect(0, 0, 256, 512);

  // Bordas brancas / guias neon sutis
  ctx.fillStyle = 'rgba(210, 225, 245, 0.7)';
  ctx.fillRect(8, 0, 5, 512);
  ctx.fillRect(243, 0, 5, 512);

  // Linha dupla amarela central
  ctx.fillStyle = '#e6a817';
  ctx.fillRect(122, 0, 4, 512);
  ctx.fillRect(130, 0, 4, 512);

  // Linhas tracejadas de faixa
  ctx.fillStyle = 'rgba(230, 240, 255, 0.55)';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(66, y, 4, 34);
    ctx.fillRect(186, y, 4, 34);
  }

  // Leve brilho de asfalto úmido
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = 'rgba(130,170,220,0.06)';
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 3, 18);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Gera textura de fachada de prédio noturno com janelas acesas
function createBuildingTexture(seed, accentHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  const darkTones = ['#0d1220', '#111626', '#151424', '#0f1822', '#171a24'];
  ctx.fillStyle = darkTones[seed % darkTones.length];
  ctx.fillRect(0, 0, 256, 512);

  // Linhas arquitetônicas
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 2, 512);
  }

  // Janelas acesas aleatórias determinísticas
  let s = (seed + 1) * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  const winColors = ['#ffd98c', '#8fd8ff', '#ffe6b3', '#b5ecff', accentHex];
  const cols = 8;
  const rows = 20;
  const padX = 7;
  const padY = 7;
  const w = (256 - padX * (cols + 1)) / cols;
  const h = (512 - padY * (rows + 1)) / rows;

  for (let r = 1; r < rows - 1; r++) {
    const floorLitChance = 0.25 + rand() * 0.45;
    for (let col = 0; col < cols; col++) {
      const lit = rand() < floorLitChance;
      const wx = padX + col * (w + padX);
      const wy = padY + r * (h + padY);
      if (lit) {
        const wc = winColors[Math.floor(rand() * winColors.length)];
        ctx.fillStyle = wc;
        ctx.globalAlpha = 0.55 + rand() * 0.45;
        ctx.fillRect(wx, wy, w, h);
        ctx.globalAlpha = 1.0;
      } else {
        ctx.fillStyle = '#070a12';
        ctx.fillRect(wx, wy, w, h);
      }
    }
  }

  // Faixa neon horizontal no topo do prédio
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 4, 256, 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Gera outdoor neon luminoso estilo NFSU2
function createBillboardTexture(title, subtitle, colorHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#070a14';
  ctx.fillRect(0, 0, 512, 192);

  // Moldura neon
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);

  // Glow interno
  const g = ctx.createLinearGradient(0, 0, 512, 192);
  g.addColorStop(0, `${colorHex}33`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(14, 14, 484, 164);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = colorHex;
  ctx.shadowBlur = 20;
  ctx.fillText(title, 256, 98);

  ctx.fillStyle = colorHex;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(subtitle, 256, 146);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildNightCity(scene) {
  const cityGroup = new THREE.Group();
  const colliders = []; // { minX, maxX, minZ, maxZ, type }
  const glowTex = getGlowTexture();

  // 1. Céu noturno com estrelas + lua neon
  const skyGeo = new THREE.SphereGeometry(1100, 24, 16);
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 512;
  skyCanvas.height = 256;
  const sctx = skyCanvas.getContext('2d');
  const sg = sctx.createLinearGradient(0, 0, 0, 256);
  sg.addColorStop(0.0, '#030612');
  sg.addColorStop(0.42, '#070d24');
  sg.addColorStop(0.54, '#161438');
  sg.addColorStop(0.62, '#22153c');
  sg.addColorStop(1.0, '#080b14');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 512, 256);
  // Estrelas
  for (let i = 0; i < 320; i++) {
    const sx = Math.random() * 512;
    const sy = Math.random() * 120;
    const sz = Math.random() < 0.15 ? 2 : 1;
    sctx.fillStyle = `rgba(220,235,255,${0.3 + Math.random() * 0.7})`;
    sctx.fillRect(sx, sy, sz, sz);
  }
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const skyMesh = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  cityGroup.add(skyMesh);

  // 2. Chão principal (asfalto úmido contínuo)
  const asphaltTex = createAsphaltTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.30,
    metalness: 0.35,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  cityGroup.add(ground);

  // 3. Avenidas com faixas amarelas e brancas
  const { gridLines, roadWidth, sidewalkWidth, mapHalfSize } = CITY_CONFIG;
  const roadTexBase = createRoadStripeTexture();
  const roadLength = mapHalfSize * 2;

  // Avenidas Norte-Sul (alinhadas ao eixo Z)
  const nsTex = roadTexBase.clone();
  nsTex.needsUpdate = true;
  nsTex.repeat.set(1, 24);
  const nsMat = new THREE.MeshStandardMaterial({
    map: nsTex,
    roughness: 0.28,
    metalness: 0.32,
  });

  // Avenidas Leste-Oeste (alinhadas ao eixo X)
  const ewTex = roadTexBase.clone();
  ewTex.needsUpdate = true;
  ewTex.repeat.set(1, 24);
  const ewMat = new THREE.MeshStandardMaterial({
    map: ewTex,
    roughness: 0.28,
    metalness: 0.32,
  });

  for (const gx of gridLines) {
    const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, roadLength), nsMat);
    roadNS.rotation.x = -Math.PI / 2;
    roadNS.position.set(gx, 0.015, 0);
    cityGroup.add(roadNS);
  }
  for (const gz of gridLines) {
    const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, roadLength), ewMat);
    roadEW.rotation.x = -Math.PI / 2;
    roadEW.rotation.z = Math.PI / 2;
    roadEW.position.set(0, 0.02, gz);
    cityGroup.add(roadEW);
  }

  // Cruzamentos limpos (quadrados escuros nos encontros de avenidas)
  const interMat = new THREE.MeshStandardMaterial({ color: 0x171c26, roughness: 0.28, metalness: 0.32 });
  const interGeo = new THREE.PlaneGeometry(roadWidth, roadWidth);
  for (const gx of gridLines) {
    for (const gz of gridLines) {
      const inter = new THREE.Mesh(interGeo, interMat);
      inter.rotation.x = -Math.PI / 2;
      inter.position.set(gx, 0.025, gz);
      cityGroup.add(inter);
    }
  }

  // 4. Quarteirões, Calçadas e Prédios Neon
  const accentPalette = ['#00d4ff', '#ff2299', '#ff7700', '#00ff88', '#aa44ff', '#ffdd00'];
  const buildingMaterials = [];
  for (let i = 0; i < 12; i++) {
    const tex = createBuildingTexture(i, accentPalette[i % accentPalette.length]);
    buildingMaterials.push(new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.42,
      metalness: 0.45,
      emissive: new THREE.Color(0x111828),
      emissiveMap: tex,
      emissiveIntensity: 0.55,
    }));
  }
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x10141e, roughness: 0.7, metalness: 0.3 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x222836, roughness: 0.65, metalness: 0.2 });

  const billboardSpecs = [
    { title: 'SKYLINE R34', sub: 'TURBO GARAGE • BAYVIEW', col: '#00d4ff' },
    { title: 'UNDERGROUND', sub: 'CORRIDA NOTURNA • NITRO', col: '#ff22aa' },
    { title: 'NOS EXTREME', sub: 'POTÊNCIA MÁXIMA', col: '#00ff66' },
    { title: 'DRIFT KING', sub: 'DESAFIO DAS DOCAS', col: '#ff7700' },
    { title: 'VICE NIGHTS', sub: 'FM 106.4 • RÁDIO LOCAL', col: '#cc44ff' },
  ];
  const billboardMats = billboardSpecs.map(spec => new THREE.MeshBasicMaterial({
    map: createBillboardTexture(spec.title, spec.sub, spec.col),
  }));

  // Espaço entre duas linhas adjacentes da grade: 150m. Avenida ocupa 26m -> bloco útil = 124m
  const blockClearance = roadWidth * 0.5 + 1.5; // 14.5m do centro da avenida
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Posição reservada da Garagem Central (bloco entre x=[-75..75] e z=[-75..75], centro em 0,0)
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

      // Calçada elevada do quarteirão
      const sw = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.28, bd), sidewalkMat);
      sw.position.set(cx, 0.14, cz);
      cityGroup.add(sw);

      // Bloco central (0,0) vira Praça + Garagem Skyline Underground!
      const isCenterBlock = Math.abs(cx) < 10 && Math.abs(cz) < 10;
      if (isCenterBlock) {
        // Galpão estiloso da Garagem no lado norte do quarteirão central, deixando pátio aberto ao sul
        const gW = 42, gH = 14, gD = 32;
        const gx = cx;
        const gz = cz - 26;
        const gMat = new THREE.MeshStandardMaterial({ color: 0x171d2c, roughness: 0.4, metalness: 0.6 });
        const garageBuilding = new THREE.Mesh(new THREE.BoxGeometry(gW, gH, gD), gMat);
        garageBuilding.position.set(gx, gH * 0.5 + 0.28, gz);
        cityGroup.add(garageBuilding);

        // Letreiro neon da garagem
        const signMat = new THREE.MeshBasicMaterial({
          map: createBillboardTexture('GARAGEM', 'SKYLINE UNDERGROUND [G]', '#00ff88'),
        });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(24, 9), signMat);
        sign.position.set(gx, gH - 2, gz + gD * 0.5 + 0.2);
        cityGroup.add(sign);

        // Faixa neon ao redor da garagem
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(gW + 0.6, 0.55, gD + 0.6),
          new THREE.MeshBasicMaterial({ color: 0x00ff88 })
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

      // Colisor do miolo interno do quarteirão (prédios recuados da calçada)
      const inset = sidewalkWidth + 2.0;
      const innerW = bw - inset * 2;
      const innerD = bd - inset * 2;

      // Divide quarteirão em 2x2 prédios variados para silhueta rica de cidade
      const subCols = 2;
      const subRows = 2;
      const subW = innerW / subCols;
      const subD = innerD / subRows;

      for (let sx = 0; sx < subCols; sx++) {
        for (let sz = 0; sz < subRows; sz++) {
          const px = (minX + inset) + (sx + 0.5) * subW;
          const pz = (minZ + inset) + (sz + 0.5) * subD;

          const distFromCenter = Math.hypot(px, pz);
          // Prédios mais altos no centro (Downtown), mais baixos nas bordas (Industrial/Porto)
          const heightFactor = Math.max(0.35, 1.35 - distFromCenter / 460);
          const bH = (16 + rand() * 58) * heightFactor;
          const bW = subW * (0.76 + rand() * 0.16);
          const bD = subD * (0.76 + rand() * 0.16);

          const matIdx = Math.floor(rand() * buildingMaterials.length);
          const bMat = buildingMaterials[matIdx];
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(bW, bH, bD),
            [bMat, bMat, roofMat, roofMat, bMat, bMat]
          );
          mesh.position.set(px, bH * 0.5 + 0.28, pz);
          cityGroup.add(mesh);

          // Faixa neon luminosa no topo dos prédios mais altos
          if (bH > 32 && rand() > 0.35) {
            const neonHex = accentPalette[Math.floor(rand() * accentPalette.length)];
            const strip = new THREE.Mesh(
              new THREE.BoxGeometry(bW + 0.4, 0.6, bD + 0.4),
              new THREE.MeshBasicMaterial({ color: neonHex })
            );
            strip.position.set(px, bH + 0.3, pz);
            cityGroup.add(strip);
          }

          // Outdoors neon em alguns prédios voltados para a rua
          if (rand() < 0.18) {
            const bbMat = billboardMats[Math.floor(rand() * billboardMats.length)];
            const bb = new THREE.Mesh(new THREE.PlaneGeometry(16, 6.2), bbMat);
            const faceSide = sz === 0 ? -1 : 1;
            bb.position.set(px, Math.min(bH * 0.6, 16), pz + faceSide * (bD * 0.5 + 0.3));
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

  // 5. Postes de iluminação urbana com halos luminosos (InstancedMesh para máxima performance!)
  const polePositions = [];
  for (const gx of gridLines) {
    for (let z = -mapHalfSize + 30; z <= mapHalfSize - 30; z += 50) {
      // Evita colocar poste no meio de cruzamentos
      const nearCross = gridLines.some(gz => Math.abs(z - gz) < roadWidth * 0.72);
      if (nearCross) continue;
      polePositions.push({ x: gx - roadWidth * 0.5 - 1.2, z, side: 1 });
      polePositions.push({ x: gx + roadWidth * 0.5 + 1.2, z, side: -1 });
    }
  }

  const poleGeo = new THREE.CylinderGeometry(0.14, 0.18, 9.5, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a3140, metalness: 0.7, roughness: 0.4 });
  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, polePositions.length);
  const dummy = new THREE.Object3D();

  const warmGlowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffb86c,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cyanGlowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x44d8ff,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  polePositions.forEach((p, idx) => {
    dummy.position.set(p.x, 4.75, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    // Adiciona halo luminoso no topo do poste (alternando tons quentes e azulados)
    const isCyan = Math.abs(p.x) < 160;
    const sp = new THREE.Sprite(isCyan ? cyanGlowMat : warmGlowMat);
    sp.position.set(p.x + p.side * 1.4, 9.4, p.z);
    sp.scale.set(5.2, 5.2, 1);
    cityGroup.add(sp);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  cityGroup.add(poleInst);

  // 6. Barreiras neon perimetrais ao redor da cidade (Anel Viário)
  const wallH = 3.2;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x181f2e, roughness: 0.45, metalness: 0.55 });
  const neonRailMat = new THREE.MeshBasicMaterial({ color: 0x00ccff });
  const wallLen = mapHalfSize * 2 + 8;

  const walls = [
    { x: 0, z: -mapHalfSize, w: wallLen, d: 4 },
    { x: 0, z:  mapHalfSize, w: wallLen, d: 4 },
    { x: -mapHalfSize, z: 0, w: 4, d: wallLen },
    { x:  mapHalfSize, z: 0, w: 4, d: wallLen },
  ];
  for (const wl of walls) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(wl.w, wallH, wl.d), wallMat);
    m.position.set(wl.x, wallH * 0.5, wl.z);
    cityGroup.add(m);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(wl.w, 0.35, wl.d + 0.2), neonRailMat);
    rail.position.set(wl.x, wallH + 0.1, wl.z);
    cityGroup.add(rail);
  }

  // 7. Marcador da Garagem no mundo aberto (anel brilhante verde no pátio central)
  const garageSpotPos = new THREE.Vector3(0, 0, 12);
  const ringGeo = new THREE.RingGeometry(4.5, 5.6, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00ff88,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  const garageRing = new THREE.Mesh(ringGeo, ringMat);
  garageRing.rotation.x = -Math.PI / 2;
  garageRing.position.set(garageSpotPos.x, 0.08, garageSpotPos.z);
  cityGroup.add(garageRing);

  const pillarMat = new THREE.MeshBasicMaterial({
    color: 0x00ff88,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const garagePillar = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 18, 24, 1, true), pillarMat);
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
      const pulse = 0.65 + Math.sin(time * 3.5) * 0.25;
      ringMat.opacity = pulse;
      garageRing.rotation.z = time * 0.9;
    },
  };
}
