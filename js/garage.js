import * as THREE from '../vendor/three/three.module.min.js';
import {
  CARS_CATALOG,
  NEON_COLORS,
  PAINT_COLORS,
  RIM_COLORS,
  LIVERY_STYLES,
  SPOILER_STYLES,
  UPGRADE_DEFS,
  getCarById,
} from './cars-data.js';
import { buildPlayerCarMesh } from './car-builder.js';

const SAVE_KEY = 'skyline_underground_save_v1';

export function createDefaultSave() {
  const configs = {};
  for (const car of CARS_CATALOG) {
    configs[car.id] = {
      paint: car.defaults.paint,
      neon: car.defaults.neon,
      rims: car.defaults.rims,
      livery: car.defaults.livery,
      spoiler: car.defaults.spoiler,
      upgrades: { engine: 0, turbo: 0, nitro: 0, tires: 0 },
    };
  }
  return {
    money: 12000, // Dinheiro inicial generoso para customizar o Skyline ou comprar outro carro!
    reputation: 0,
    selectedCarId: 'skyline_r34',
    unlockedCars: ['skyline_r34'],
    carConfigs: configs,
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw);
    const def = createDefaultSave();
    // Garante que todos os carros existam no save mesmo após atualizações
    const mergedConfigs = { ...def.carConfigs };
    if (parsed.carConfigs) {
      for (const id of Object.keys(def.carConfigs)) {
        if (parsed.carConfigs[id]) {
          mergedConfigs[id] = {
            ...def.carConfigs[id],
            ...parsed.carConfigs[id],
            upgrades: { ...def.carConfigs[id].upgrades, ...(parsed.carConfigs[id].upgrades || {}) },
          };
        }
      }
    }
    const sel = mergedConfigs[parsed.selectedCarId] ? parsed.selectedCarId : 'skyline_r34';
    return {
      ...def,
      ...parsed,
      selectedCarId: sel,
      unlockedCars: Array.from(new Set(['skyline_r34', ...(parsed.unlockedCars || []).filter(id => mergedConfigs[id])])),
      carConfigs: mergedConfigs,
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignora se localStorage estiver bloqueado
  }
}

/**
 * Gerencia a câmera de showroom na Garagem e o painel interativo de customização/upgrades
 */
export class GarageController {
  constructor(scene, save, onApplyCar) {
    this.scene = scene;
    this.save = save;
    this.onApplyCar = onApplyCar;

    this.active = false;
    this.previewCarId = save.selectedCarId;
    this.orbitAngle = 0.65;
    this.turntableGroup = new THREE.Group();
    this.turntableGroup.position.set(0, 0.05, 12);
    this.turntableGroup.visible = false;
    this.previewCarBuilt = null;

    // Plataforma giratória estilo showroom Underground 2
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.7, 0.24, 48),
      new THREE.MeshPhysicalMaterial({ color: 0x10141c, roughness: 0.16, metalness: 0.75, clearcoat: 0.8 })
    );
    baseDisc.position.y = 0.12;
    this.turntableGroup.add(baseDisc);

    const rimLight = new THREE.Mesh(
      new THREE.TorusGeometry(4.5, 0.06, 12, 48),
      new THREE.MeshStandardMaterial({ color: 0x00d4ff, emissive: 0x00d4ff, emissiveIntensity: 2.2 })
    );
    rimLight.rotation.x = Math.PI / 2;
    rimLight.position.y = 0.25;
    this.turntableGroup.add(rimLight);

    const spotTop = new THREE.PointLight(0xffffff, 28, 22, 1.4);
    spotTop.position.set(0, 6.5, 0);
    this.turntableGroup.add(spotTop);

    const spotSide = new THREE.PointLight(0xaad8ff, 14, 18, 1.5);
    spotSide.position.set(5, 2.5, 5);
    this.turntableGroup.add(spotSide);

    this.scene.add(this.turntableGroup);
  }

  open() {
    this.active = true;
    this.previewCarId = this.save.selectedCarId;
    this.turntableGroup.visible = true;
    this.rebuildPreviewMesh();
    this.renderUI();
    document.getElementById('garage-overlay').classList.remove('hidden');
  }

  close() {
    this.active = false;
    this.turntableGroup.visible = false;
    if (this.previewCarBuilt) {
      this.turntableGroup.remove(this.previewCarBuilt.root);
      this.previewCarBuilt = null;
    }
    document.getElementById('garage-overlay').classList.add('hidden');
    // Garante que o carro selecionado esteja aplicado no mundo
    this.onApplyCar(this.save.selectedCarId, this.save.carConfigs[this.save.selectedCarId]);
  }

  rebuildPreviewMesh() {
    if (this.previewCarBuilt) {
      this.turntableGroup.remove(this.previewCarBuilt.root);
    }
    const cfg = this.save.carConfigs[this.previewCarId];
    this.previewCarBuilt = buildPlayerCarMesh(this.previewCarId, cfg);
    this.previewCarBuilt.root.position.set(0, 0.24, 0);
    this.turntableGroup.add(this.previewCarBuilt.root);
  }

  update(dt, camera) {
    if (!this.active) return;
    this.orbitAngle += dt * 0.42;
    const cx = this.turntableGroup.position.x;
    const cz = this.turntableGroup.position.z;
    const radius = 8.4;
    camera.position.set(
      cx + Math.sin(this.orbitAngle) * radius,
      3.1,
      cz + Math.cos(this.orbitAngle) * radius
    );
    camera.lookAt(cx, 1.15, cz);
    camera.fov += (52 - camera.fov) * Math.min(1, 8 * dt);
    camera.updateProjectionMatrix();

    if (this.previewCarBuilt) {
      this.previewCarBuilt.setNitroActive(false, 0);
    }
  }

  renderUI() {
    const moneyEl = document.getElementById('garage-money');
    if (moneyEl) moneyEl.textContent = `R$ ${this.save.money.toLocaleString('pt-BR')}`;

    const carDef = getCarById(this.previewCarId);
    const isUnlocked = this.save.unlockedCars.includes(this.previewCarId);
    const isSelected = this.save.selectedCarId === this.previewCarId;
    const cfg = this.save.carConfigs[this.previewCarId];

    // Lista de carros
    const listEl = document.getElementById('garage-car-list');
    listEl.innerHTML = '';
    for (const c of CARS_CATALOG) {
      const unlocked = this.save.unlockedCars.includes(c.id);
      const selected = this.save.selectedCarId === c.id;
      const btn = document.createElement('button');
      btn.className = `garage-car-btn ${c.id === this.previewCarId ? 'active' : ''}`;
      btn.innerHTML = `
        <div class="car-btn-name">${c.name}</div>
        <div class="car-btn-sub">${c.subtitle}</div>
        <div class="car-btn-tag ${unlocked ? (selected ? 'tag-equipped' : 'tag-owned') : 'tag-price'}">
          ${selected ? 'EQUIPADO' : unlocked ? 'NA GARAGEM' : `R$ ${c.price.toLocaleString('pt-BR')}`}
        </div>
      `;
      btn.onclick = () => {
        this.previewCarId = c.id;
        this.rebuildPreviewMesh();
        this.renderUI();
      };
      listEl.appendChild(btn);
    }

    // Título e Botão de Comprar / Selecionar
    document.getElementById('garage-car-title').textContent = carDef.name;
    document.getElementById('garage-car-subtitle').textContent = carDef.subtitle;

    const actionBtn = document.getElementById('garage-action-btn');
    if (!isUnlocked) {
      actionBtn.textContent = `COMPRAR POR R$ ${carDef.price.toLocaleString('pt-BR')}`;
      actionBtn.disabled = this.save.money < carDef.price;
      actionBtn.className = 'btn-neon btn-buy';
      actionBtn.onclick = () => {
        if (this.save.money >= carDef.price) {
          this.save.money -= carDef.price;
          this.save.unlockedCars.push(carDef.id);
          this.save.selectedCarId = carDef.id;
          persistSave(this.save);
          this.renderUI();
        }
      };
    } else if (!isSelected) {
      actionBtn.textContent = 'SELECIONAR ESTE CARRO';
      actionBtn.disabled = false;
      actionBtn.className = 'btn-neon btn-equip';
      actionBtn.onclick = () => {
        this.save.selectedCarId = carDef.id;
        persistSave(this.save);
        this.renderUI();
      };
    } else {
      actionBtn.textContent = 'CARRO PRINCIPAL ATIVO ✓';
      actionBtn.disabled = false;
      actionBtn.className = 'btn-neon btn-active';
      actionBtn.onclick = () => this.close();
    }

    // Barras de estatísticas
    const up = cfg.upgrades;
    const topSpeed = Math.min(410, carDef.stats.topSpeed + up.engine * 16 + up.turbo * 8);
    const accelPct = Math.min(100, Math.round((carDef.stats.accel * 62) + up.engine * 7 + up.turbo * 9));
    const handPct = Math.min(100, Math.round((carDef.stats.handling * 65) + up.tires * 9));
    const nosPct = Math.min(100, Math.round((carDef.stats.nitroPower * 60) + up.nitro * 11));

    document.getElementById('garage-stats').innerHTML = `
      <div class="stat-row"><span>Vel. Máx (${topSpeed} km/h)</span><div class="stat-bar"><div style="width:${Math.min(100, (topSpeed / 400) * 100)}%"></div></div></div>
      <div class="stat-row"><span>Aceleração / Turbo</span><div class="stat-bar"><div style="width:${accelPct}%"></div></div></div>
      <div class="stat-row"><span>Controle / Drift</span><div class="stat-bar"><div style="width:${handPct}%"></div></div></div>
      <div class="stat-row"><span>Potência NOS</span><div class="stat-bar"><div style="width:${nosPct}%"></div></div></div>
    `;

    // Customização Visual (Pintura, Neon, Rodas, Decalque, Aerofólio)
    const customEl = document.getElementById('garage-visual-controls');
    customEl.innerHTML = '';

    const addSwatchGroup = (label, items, currentVal, onPick, isHex = true) => {
      const wrap = document.createElement('div');
      wrap.className = 'custom-group';
      wrap.innerHTML = `<div class="custom-label">${label}</div>`;
      const row = document.createElement('div');
      row.className = 'swatch-row';
      for (const it of items) {
        const val = isHex ? it.hex : it.id;
        const sw = document.createElement('button');
        sw.className = `swatch ${currentVal === val ? 'selected' : ''}`;
        sw.title = it.name;
        sw.style.background = it.css || it.hex;
        sw.disabled = !isUnlocked;
        sw.onclick = () => {
          onPick(val);
          persistSave(this.save);
          this.rebuildPreviewMesh();
          this.renderUI();
        };
        row.appendChild(sw);
      }
      wrap.appendChild(row);
      customEl.appendChild(wrap);
    };

    const addPillGroup = (label, items, currentVal, onPick) => {
      const wrap = document.createElement('div');
      wrap.className = 'custom-group';
      wrap.innerHTML = `<div class="custom-label">${label}</div>`;
      const row = document.createElement('div');
      row.className = 'pill-row';
      for (const it of items) {
        const btn = document.createElement('button');
        btn.className = `pill-btn ${currentVal === it.id ? 'selected' : ''}`;
        btn.textContent = it.name;
        btn.disabled = !isUnlocked;
        btn.onclick = () => {
          onPick(it.id);
          persistSave(this.save);
          this.rebuildPreviewMesh();
          this.renderUI();
        };
        row.appendChild(btn);
      }
      wrap.appendChild(row);
      customEl.appendChild(wrap);
    };

    addSwatchGroup('Pintura da Carroceria', PAINT_COLORS, cfg.paint, v => { cfg.paint = v; }, true);
    addSwatchGroup('Neon Underglow (NFSU2)', NEON_COLORS, cfg.neon, v => { cfg.neon = v; }, false);
    addSwatchGroup('Cor das Rodas', RIM_COLORS, cfg.rims, v => { cfg.rims = v; }, true);
    addPillGroup('Estilo / Pintura', LIVERY_STYLES, cfg.livery, v => { cfg.livery = v; });

    // Upgrades de Performance
    const upEl = document.getElementById('garage-upgrades');
    upEl.innerHTML = '';
    for (const u of UPGRADE_DEFS) {
      const lvl = cfg.upgrades[u.id] || 0;
      const isMax = lvl >= 3;
      const nextCost = isMax ? 0 : u.costs[lvl + 1];
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div>
          <div class="up-title">${u.name} <span class="up-lvl">NV ${lvl}/3</span></div>
          <div class="up-desc">${u.desc}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'btn-up';
      if (isMax) {
        btn.textContent = 'MÁXIMO';
        btn.disabled = true;
      } else {
        btn.textContent = `UP R$ ${nextCost.toLocaleString('pt-BR')}`;
        btn.disabled = !isUnlocked || this.save.money < nextCost;
        btn.onclick = () => {
          if (this.save.money >= nextCost) {
            this.save.money -= nextCost;
            cfg.upgrades[u.id] = lvl + 1;
            persistSave(this.save);
            this.renderUI();
          }
        };
      }
      row.appendChild(btn);
      upEl.appendChild(row);
    }
  }
}
