import * as THREE from '../vendor/three/three.module.min.js';
import { getGlowTexture } from './car-builder.js';

/**
 * Sistema de partículas avançado:
 * - Marcas de pneu (Skidmarks) persistentes no asfalto durante Drift
 * - Fumaça volumétrica densa dos pneus traseiros
 * - Faíscas HDR (brilham no UnrealBloomPass!)
 * - Chuva noturna fina ao redor do carro
 */
export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];

    // Pool circular de marcas de derrapagem (skidmarks) no asfalto
    this.maxSkids = 260;
    this.skidMeshes = [];
    this.skidCursor = 0;
    this.skidGeo = new THREE.PlaneGeometry(0.32, 1.05);
    this.skidGeo.rotateX(-Math.PI / 2);
    this.skidMat = new THREE.MeshBasicMaterial({
      color: 0x050608,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    for (let i = 0; i < this.maxSkids; i++) {
      const m = new THREE.Mesh(this.skidGeo, this.skidMat);
      m.visible = false;
      scene.add(m);
      this.skidMeshes.push(m);
    }
    this.skidCooldown = 0;

    this.smokeGeo = new THREE.PlaneGeometry(1.15, 1.15);
    const glowTex = getGlowTexture();

    this.smokeMatBase = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xcfdbf0,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.sparkGeo = new THREE.BoxGeometry(0.09, 0.09, 0.55);
    this.sparkMatBase = new THREE.MeshBasicMaterial({
      color: 0xffbb44,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Chuva noturna em traços verticais finos (LineSegments para realismo cinematográfico!)
    const rainCount = 340;
    const rainPos = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 85;
      const ry = Math.random() * 28;
      const rz = (Math.random() - 0.5) * 85;
      rainPos[i * 6] = rx;
      rainPos[i * 6 + 1] = ry;
      rainPos[i * 6 + 2] = rz;
      rainPos[i * 6 + 3] = rx;
      rainPos[i * 6 + 4] = ry - 0.85;
      rainPos[i * 6 + 5] = rz;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0x99ccff,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainEnabled = true;
    scene.add(this.rainLines);
  }

  addSkidmarks(x, z, yaw, dt) {
    this.skidCooldown -= dt;
    if (this.skidCooldown > 0) return;
    this.skidCooldown = 0.025;

    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);

    for (const side of [-0.90, 0.90]) {
      const m = this.skidMeshes[this.skidCursor];
      this.skidCursor = (this.skidCursor + 1) % this.maxSkids;
      m.position.set(x - fx * 1.42 + rx * side, 0.036, z - fz * 1.42 + rz * side);
      m.rotation.y = yaw;
      m.visible = true;
    }
  }

  emitDriftSmoke(x, z, yaw, count = 2) {
    if (this.particles.length > 150) return;
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);

    for (const side of [-0.90, 0.90]) {
      for (let i = 0; i < Math.ceil(count * 0.5); i++) {
        const px = x - fx * 1.45 + rx * side + (Math.random() - 0.5) * 0.25;
        const pz = z - fz * 1.45 + rz * side + (Math.random() - 0.5) * 0.25;
        const mat = this.smokeMatBase.clone();
        const mesh = new THREE.Mesh(this.smokeGeo, mat);
        mesh.position.set(px, 0.28, pz);
        this.scene.add(mesh);
        this.particles.push({
          type: 'smoke',
          mesh,
          vx: (Math.random() - 0.5) * 2.4,
          vy: 1.5 + Math.random() * 1.6,
          vz: (Math.random() - 0.5) * 2.4,
          life: 0,
          maxLife: 0.60 + Math.random() * 0.38,
          startScale: 0.85,
          endScale: 3.8,
        });
      }
    }
  }

  emitSparks(x, z, count = 16) {
    if (this.particles.length > 190) return;
    for (let i = 0; i < count; i++) {
      const mat = this.sparkMatBase.clone();
      mat.color.setHex(Math.random() < 0.55 ? 0xffe066 : 0xff6611);
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.set(x, 0.52 + Math.random() * 0.35, z);
      const angle = Math.random() * Math.PI * 2;
      const spd = 7 + Math.random() * 16;
      mesh.rotation.y = angle;
      this.scene.add(mesh);
      this.particles.push({
        type: 'spark',
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 3.8 + Math.random() * 6.5,
        vz: Math.sin(angle) * spd,
        life: 0,
        maxLife: 0.30 + Math.random() * 0.25,
      });
    }
  }

  update(dt, playerX, playerZ, camera) {
    this.rainLines.visible = this.rainEnabled;
    if (this.rainEnabled) {
      this.rainLines.position.set(playerX, 0, playerZ);
      const posAttr = this.rainLines.geometry.getAttribute('position');
      const arr = posAttr.array;
      const fall = 38 * dt;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= fall;
        arr[i + 4] -= fall;
        if (arr[i + 1] < 0) {
          const ny = 24 + Math.random() * 5;
          arr[i + 1] = ny;
          arr[i + 4] = ny - 0.85;
        }
      }
      posAttr.needsUpdate = true;
    }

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
        p.mesh.material.opacity = (1 - t) * 0.44;
        if (camera) p.mesh.lookAt(camera.position);
      } else if (p.type === 'spark') {
        p.vy -= 22 * dt;
        p.mesh.material.opacity = 1 - t;
      }
    }
  }
}
