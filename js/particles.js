import * as THREE from '../vendor/three/three.module.min.js';
import { getGlowTexture } from './car-builder.js';

/**
 * Sistema de partículas leve para fumaça de drift, faíscas de colisão e chuva noturna
 */
export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.smokeGeo = new THREE.PlaneGeometry(1.1, 1.1);
    const glowTex = getGlowTexture();

    this.smokeMatBase = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xdce6f2,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.sparkGeo = new THREE.BoxGeometry(0.12, 0.12, 0.45);
    this.sparkMatBase = new THREE.MeshBasicMaterial({
      color: 0xffaa33,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Chuva leve noturna (Points ao redor do carro)
    const rainCount = 420;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 90;
      rainPos[i * 3 + 1] = Math.random() * 28;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0x88bbff,
      size: 0.22,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.rainEnabled = true;
    scene.add(this.rainPoints);
  }

  emitDriftSmoke(x, z, yaw, count = 2) {
    if (this.particles.length > 140) return;
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);

    // Pneus traseiros esquerdo e direito
    for (const side of [-0.88, 0.88]) {
      for (let i = 0; i < Math.ceil(count * 0.5); i++) {
        const px = x - fx * 1.45 + rx * side + (Math.random() - 0.5) * 0.3;
        const pz = z - fz * 1.45 + rz * side + (Math.random() - 0.5) * 0.3;
        const mat = this.smokeMatBase.clone();
        const mesh = new THREE.Mesh(this.smokeGeo, mat);
        mesh.position.set(px, 0.28, pz);
        mesh.rotation.x = -Math.PI / 2;
        this.scene.add(mesh);
        this.particles.push({
          type: 'smoke',
          mesh,
          vx: (Math.random() - 0.5) * 2.2,
          vy: 1.4 + Math.random() * 1.5,
          vz: (Math.random() - 0.5) * 2.2,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          startScale: 0.8,
          endScale: 3.4,
        });
      }
    }
  }

  emitSparks(x, z, count = 14) {
    if (this.particles.length > 180) return;
    for (let i = 0; i < count; i++) {
      const mat = this.sparkMatBase.clone();
      mat.color.setHex(Math.random() < 0.5 ? 0xffcc44 : 0xff6611);
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.set(x, 0.55 + Math.random() * 0.4, z);
      const angle = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 14;
      mesh.rotation.y = angle;
      this.scene.add(mesh);
      this.particles.push({
        type: 'spark',
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 3.5 + Math.random() * 6.0,
        vz: Math.sin(angle) * spd,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.25,
      });
    }
  }

  update(dt, playerX, playerZ, camera) {
    // Atualiza chuva acompanhando o jogador
    this.rainPoints.visible = this.rainEnabled;
    if (this.rainEnabled) {
      this.rainPoints.position.set(playerX, 0, playerZ);
      const posAttr = this.rainPoints.geometry.getAttribute('position');
      const arr = posAttr.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= 34 * dt;
        if (arr[i + 1] < 0) {
          arr[i + 1] = 26 + Math.random() * 4;
        }
      }
      posAttr.needsUpdate = true;
    }

    // Atualiza fumaça e faíscas
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;

      if (p.type === 'smoke') {
        const s = p.startScale + (p.endScale - p.startScale) * t;
        p.mesh.scale.set(s, s, 1);
        p.mesh.material.opacity = (1 - t) * 0.42;
        if (camera) p.mesh.lookAt(camera.position);
      } else if (p.type === 'spark') {
        p.vy -= 22 * dt;
        p.mesh.material.opacity = 1 - t;
      }
    }
  }
}
