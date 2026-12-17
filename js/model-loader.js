import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from '../vendor/three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from '../vendor/three/addons/libs/meshopt_decoder.module.js';
import { CARS_CATALOG } from './cars-data.js';

export const EXTRA_MODELS = {
  police: './assets/models/cars/police_gtr.glb',
  traffic_taxi: './assets/models/cars/traffic_taxi.glb',
  traffic_malibu: './assets/models/cars/traffic_malibu.glb',
};

export const BUILDING_MODELS = {
  glass_skyscraper: './assets/models/buildings/glass_skyscraper.glb',
  art_deco_skyscraper: './assets/models/buildings/art_deco_skyscraper.glb',
  modern_office_sky: './assets/models/buildings/modern_office_sky.glb',
  hotel_building: './assets/models/buildings/hotel_building.glb',
  apartment_tower: './assets/models/buildings/apartment_tower.glb',
  concrete_garage: './assets/models/buildings/concrete_garage.glb',
  downtown_storefront: './assets/models/buildings/downtown_storefront.glb',
  movie_theater: './assets/models/buildings/movie_theater.glb',
};

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('./vendor/three/draco/gltf/');

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const assetCache = new Map();
const inFlight = new Map();

export function loadGLB(url) {
  if (assetCache.has(url)) {
    return Promise.resolve(assetCache.get(url));
  }
  if (inFlight.has(url)) {
    return inFlight.get(url);
  }
  const p = gltfLoader.loadAsync(url).then(gltf => {
    assetCache.set(url, gltf);
    inFlight.delete(url);
    return gltf;
  }).catch(err => {
    inFlight.delete(url);
    console.error('Erro ao carregar modelo:', url, err);
    throw err;
  });
  inFlight.set(url, p);
  return p;
}

export function getCachedGLB(url) {
  return assetCache.get(url) || null;
}

/**
 * Pré-carrega todos os modelos 3D reais (.glb) de carros e prédios em paralelo
 * reportando progresso (0..1) para a barra da tela inicial.
 */
export async function preloadAllModels(onProgress) {
  const urls = [
    ...CARS_CATALOG.map(c => c.glbPath),
    ...Object.values(EXTRA_MODELS),
    ...Object.values(BUILDING_MODELS),
  ];
  const uniqueUrls = Array.from(new Set(urls));
  let loaded = 0;

  await Promise.all(
    uniqueUrls.map(async url => {
      try {
        await loadGLB(url);
      } catch {
        // Segue mesmo se algum falhar
      } finally {
        loaded++;
        if (onProgress) onProgress(loaded / uniqueUrls.length, loaded, uniqueUrls.length);
      }
    })
  );
}

/**
 * Cria uma instância clonada, normalizada (comprimento L, apoiada em y=0, frente=-Z)
 * de qualquer carro .glb em cache.
 */
export function instantiateNormalizedCarGLB(url, targetLength, yawOffset = Math.PI, options = {}) {
  const gltf = getCachedGLB(url);
  if (!gltf) return null;

  const model = gltf.scene.clone(true);

  // Calcula bounding box crua antes de normalizar
  const rawBox = new THREE.Box3().setFromObject(model);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);

  const maxHoriz = Math.max(rawSize.x, rawSize.z) || 1;
  const scale = targetLength / maxHoriz;
  model.scale.setScalar(scale);

  // Recalcula box escalado para centralizar X/Z e apoiar min.y = 0
  model.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);

  // Aplica rotação para que a frente do modelo aponte exatamente para -Z
  const wrapper = new THREE.Group();
  model.position.set(-center.x, -scaledBox.min.y, -center.z);
  wrapper.add(model);
  wrapper.rotation.y = yawOffset;

  // Clona materiais para customização independente + corrige materiais específicos
  const clonedMaterials = new Set();
  const wheelNodes = [];
  const brakeLightMaterials = [];

  wrapper.traverse(obj => {
    if (obj.isMesh) {
      if (options.castShadow) obj.castShadow = true;
      obj.receiveShadow = true;

      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(m => m.clone());
      } else if (obj.material) {
        obj.material = obj.material.clone();
      }

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        clonedMaterials.add(m);

        // Correção do pneu branco na viatura policial GT-R
        if (options.fixPoliceTires && m.name === 'tire') {
          m.color.setHex(0x14161a);
          m.map = null;
          m.roughness = 0.85;
          m.metalness = 0.08;
          m.needsUpdate = true;
        }

        // Melhora reflexo de lataria e vidros
        const lowerName = (m.name || '').toLowerCase();
        if (lowerName.includes('window') || lowerName.includes('glass')) {
          if (m.roughness !== undefined) m.roughness = Math.min(m.roughness, 0.08);
          if (m.envMapIntensity !== undefined) m.envMapIntensity = 1.6;
        }
        if (
          lowerName === 'red_glass' ||
          lowerName === 'brake_lights' ||
          lowerName.includes('luz_traseira') ||
          lowerName.includes('taillight')
        ) {
          if (m.emissive) {
            m.emissive.setHex(0xff1122);
            m.emissiveIntensity = 1.4;
            brakeLightMaterials.push(m);
          }
        }
      }
    }

    // Identifica nós de roda separados se houver no modelo
    const n = (obj.name || '').toLowerCase();
    if (n.includes('wheel_fl') || n.includes('wheel_fr') || n.includes('wheel_rl') || n.includes('wheel_rr')) {
      wheelNodes.push(obj);
    }
  });

  // Mede dimensão final após rotação
  wrapper.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(wrapper);
  const finalSize = new THREE.Vector3();
  finalBox.getSize(finalSize);

  return {
    group: wrapper,
    size: finalSize,
    materials: Array.from(clonedMaterials),
    wheelNodes,
    brakeLightMaterials,
  };
}

/**
 * Instancia um modelo de prédio CC0 escalado para as dimensões urbanas desejadas,
 * com ajuste noturno realista nos materiais (mantém texturas nítidas à noite!).
 */
export function instantiateNormalizedBuildingGLB(url, targetWidth, targetHeight, targetDepth) {
  const gltf = getCachedGLB(url);
  if (!gltf) return null;

  const model = gltf.scene.clone(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);

  const sx = targetWidth / (size.x || 1);
  const sy = targetHeight / (size.y || 1);
  const sz = targetDepth / (size.z || 1);
  model.scale.set(sx, sy, sz);

  model.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);

  const wrapper = new THREE.Group();
  model.position.set(-center.x, -scaledBox.min.y, -center.z);
  wrapper.add(model);

  wrapper.traverse(obj => {
    if (obj.isMesh) {
      obj.receiveShadow = true;
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const cloned = mats.map(m => {
          const cm = m.clone();
          // Ajusta tom noturno urbano nas fachadas CC0 muito claras (sem perder reflexo de vidro!)
          if (cm.color) {
            cm.color.multiplyScalar(0.55);
          }
          if (cm.envMapIntensity !== undefined) cm.envMapIntensity = 1.35;
          return cm;
        });
        obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
      }
    }
  });

  return wrapper;
}
