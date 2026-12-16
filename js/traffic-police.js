import { CITY_CONFIG } from './city.js';
import { buildTrafficCarMesh, buildPoliceCarMesh } from './car-builder.js';

const { gridLines, mapHalfSize } = CITY_CONFIG;
const LANE_OFFSET = 6.2; // Faixa direita em relação ao centro da avenida

function pickRandomRoadSpawn() {
  const isNS = Math.random() < 0.5;
  const line = gridLines[Math.floor(Math.random() * gridLines.length)];
  const dir = Math.random() < 0.5 ? 1 : -1;
  const posAlong = (Math.random() * 2 - 1) * (mapHalfSize - 40);

  if (isNS) {
    // Avenida Norte-Sul: dir=+1 vai para +Z (sul, yaw=PI), dir=-1 vai para -Z (norte, yaw=0)
    const x = line + (dir > 0 ? -LANE_OFFSET : LANE_OFFSET);
    const z = posAlong;
    const yaw = dir > 0 ? Math.PI : 0;
    return { x, z, yaw, axis: 'z', dir, line };
  } else {
    // Avenida Leste-Oeste: dir=+1 vai para +X (leste, yaw=-PI/2), dir=-1 vai para -X (oeste, yaw=PI/2)
    const x = posAlong;
    const z = line + (dir > 0 ? LANE_OFFSET : -LANE_OFFSET);
    const yaw = dir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    return { x, z, yaw, axis: 'x', dir, line };
  }
}

export class TrafficAndPoliceSystem {
  constructor(scene) {
    this.scene = scene;
    this.traffic = [];
    this.police = [];

    // Estado da Perseguição Policial
    this.heatLevel = 0;         // 0 = tranquilo, 1..5 = perseguido
    this.chaseActive = false;
    this.chaseTimer = 0;
    this.evadeProgress = 0;     // 0..1 (1 = escapou!)
    this.bustedProgress = 0;    // 0..1 (1 = preso!)
    this.nearestPoliceDist = 999;

    this.initTraffic(22);
    this.initPolice(4);
  }

  initTraffic(count) {
    for (let i = 0; i < count; i++) {
      const sp = pickRandomRoadSpawn();
      const built = buildTrafficCarMesh(i);
      built.root.position.set(sp.x, 0, sp.z);
      built.root.rotation.y = sp.yaw;
      this.scene.add(built.root);

      this.traffic.push({
        mesh: built.root,
        x: sp.x,
        z: sp.z,
        yaw: sp.yaw,
        axis: sp.axis,
        dir: sp.dir,
        line: sp.line,
        speed: 12 + Math.random() * 10, // ~43 a 80 km/h
        nearMissCooldown: 0,
        hitCooldown: 0,
      });
    }
  }

  initPolice(count) {
    for (let i = 0; i < count; i++) {
      const sp = pickRandomRoadSpawn();
      const built = buildPoliceCarMesh();
      built.root.position.set(sp.x, 0, sp.z);
      built.root.rotation.y = sp.yaw;
      this.scene.add(built.root);

      this.police.push({
        built,
        mesh: built.root,
        x: sp.x,
        z: sp.z,
        yaw: sp.yaw,
        vx: 0,
        vz: 0,
        axis: sp.axis,
        dir: sp.dir,
        line: sp.line,
        active: i < 2, // 2 patrulhando sempre, +2 entram na perseguição em Heat >= 2
        hitCooldown: 0,
      });
      built.root.visible = i < 2;
    }
  }

  triggerChase(initialHeat = 1) {
    if (!this.chaseActive) {
      this.chaseActive = true;
      this.heatLevel = Math.max(1, initialHeat);
      this.chaseTimer = 0;
      this.evadeProgress = 0;
      this.bustedProgress = 0;
    } else {
      this.heatLevel = Math.min(5, Math.max(this.heatLevel, initialHeat));
    }
    this.syncActivePoliceCount();
  }

  stopChase() {
    this.chaseActive = false;
    this.heatLevel = 0;
    this.chaseTimer = 0;
    this.evadeProgress = 0;
    this.bustedProgress = 0;
    this.syncActivePoliceCount();
  }

  syncActivePoliceCount() {
    const desired = !this.chaseActive ? 2 : Math.min(4, 1 + this.heatLevel);
    this.police.forEach((p, idx) => {
      const wasActive = p.active;
      p.active = idx < desired;
      p.mesh.visible = p.active;
      if (p.active && !wasActive) {
        // Spawna na avenida a ~110m de distância
        const sp = pickRandomRoadSpawn();
        p.x = sp.x;
        p.z = sp.z;
        p.yaw = sp.yaw;
        p.vx = 0;
        p.vz = 0;
      }
    });
  }

  setTrafficVisible(visible) {
    for (const t of this.traffic) t.mesh.visible = visible;
  }

  setPoliceVisible(visible) {
    for (const p of this.police) p.mesh.visible = visible && p.active;
  }

  update(dt, time, playerPhysics, colliders, options = {}) {
    const allowTraffic = options.trafficEnabled !== false;
    const allowPolice = options.policeEnabled !== false;

    const events = {
      nearMiss: false,
      collisionPos: null,
      collisionStrength: 0,
      chaseStarted: false,
      escaped: false,
      escapeReward: 0,
      busted: false,
    };

    // 1. Atualiza Trânsito NPC
    if (allowTraffic) {
      const bound = mapHalfSize - 25;
      for (const car of this.traffic) {
        car.mesh.visible = true;
        if (car.nearMissCooldown > 0) car.nearMissCooldown -= dt;
        if (car.hitCooldown > 0) car.hitCooldown -= dt;

        // Move ao longo da avenida
        if (car.axis === 'z') {
          car.z += car.dir * car.speed * dt;
          if (car.z > bound || car.z < -bound) {
            car.dir *= -1;
            car.x = car.line + (car.dir > 0 ? -LANE_OFFSET : LANE_OFFSET);
            car.yaw = car.dir > 0 ? Math.PI : 0;
          }
        } else {
          car.x += car.dir * car.speed * dt;
          if (car.x > bound || car.x < -bound) {
            car.dir *= -1;
            car.z = car.line + (car.dir > 0 ? LANE_OFFSET : -LANE_OFFSET);
            car.yaw = car.dir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
          }
        }

        car.mesh.position.set(car.x, 0, car.z);
        car.mesh.rotation.y = car.yaw;

        // Verifica colisão ou Near Miss (Fina!) com o jogador
        const dx = playerPhysics.x - car.x;
        const dz = playerPhysics.z - car.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 3.45 && car.hitCooldown <= 0) {
          // Colisão com carro de trânsito
          car.hitCooldown = 0.7;
          const nx = dx / (dist || 1);
          const nz = dz / (dist || 1);
          playerPhysics.x += nx * (3.55 - dist);
          playerPhysics.z += nz * (3.55 - dist);
          playerPhysics.vx = playerPhysics.vx * 0.55 + nx * 10;
          playerPhysics.vz = playerPhysics.vz * 0.55 + nz * 10;
          events.collisionPos = { x: (playerPhysics.x + car.x) * 0.5, z: (playerPhysics.z + car.z) * 0.5 };
          events.collisionStrength = Math.min(1, playerPhysics.speedKmh / 150 + 0.25);
        } else if (
          dist >= 3.5 &&
          dist < 6.4 &&
          playerPhysics.speedKmh > 95 &&
          car.nearMissCooldown <= 0
        ) {
          car.nearMissCooldown = 3.5;
          events.nearMiss = true;
        }
      }
    } else {
      for (const car of this.traffic) car.mesh.visible = false;
    }

    // 2. Atualiza Polícia (Patrulha + Perseguição Dinâmica!)
    this.nearestPoliceDist = 999;
    if (!allowPolice) {
      for (const p of this.police) p.mesh.visible = false;
      return events;
    }

    const bound = mapHalfSize - 15;
    for (const p of this.police) {
      if (!p.active) continue;
      p.mesh.visible = true;
      if (p.hitCooldown > 0) p.hitCooldown -= dt;

      const dx = playerPhysics.x - p.x;
      const dz = playerPhysics.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < this.nearestPoliceDist) this.nearestPoliceDist = dist;

      // Gatilho automático de perseguição: passar voando (>175 km/h) perto da patrulha!
      if (!this.chaseActive && dist < 38 && playerPhysics.speedKmh > 175) {
        this.triggerChase(1);
        events.chaseStarted = true;
      }

      if (!this.chaseActive) {
        // Modo Patrulha calma nas avenidas
        const patrolSpeed = 16;
        if (p.axis === 'z') {
          p.z += p.dir * patrolSpeed * dt;
          if (p.z > bound || p.z < -bound) {
            p.dir *= -1;
            p.x = p.line + (p.dir > 0 ? -LANE_OFFSET : LANE_OFFSET);
            p.yaw = p.dir > 0 ? Math.PI : 0;
          }
        } else {
          p.x += p.dir * patrolSpeed * dt;
          if (p.x > bound || p.x < -bound) {
            p.dir *= -1;
            p.z = p.line + (p.dir > 0 ? LANE_OFFSET : -LANE_OFFSET);
            p.yaw = p.dir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
          }
        }
        p.built.updateSiren(0.1); // Luzes apagadas ou suaves em patrulha
      } else {
        // Modo Perseguição ativa!
        p.built.updateSiren(time);

        // Mira ligeiramente à frente do jogador para tentar interceptar
        const leadX = playerPhysics.x + playerPhysics.vx * 0.35;
        const leadZ = playerPhysics.z + playerPhysics.vz * 0.35;
        let toX = leadX - p.x;
        let toZ = leadZ - p.z;
        const toDist = Math.hypot(toX, toZ) || 1;
        toX /= toDist;
        toZ /= toDist;

        // Desvio simples de prédios à frente (sonda 10m à frente)
        const probeX = p.x + toX * 12;
        const probeZ = p.z + toZ * 12;
        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          if (probeX > c.minX - 2 && probeX < c.maxX + 2 && probeZ > c.minZ - 2 && probeZ < c.maxZ + 2) {
            // Desvia lateralmente pela tangente
            const tmp = toX;
            toX = -toZ;
            toZ = tmp;
            break;
          }
        }

        const desiredYaw = Math.atan2(-toX, -toZ);
        let diff = desiredYaw - p.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.yaw += Math.max(-2.9 * dt, Math.min(2.9 * dt, diff));

        // Velocidade da polícia escala com o Heat (desafiadora, mas fugível com Skyline + Nitro!)
        const maxPoliceMs = (44 + this.heatLevel * 6.5) * (dist > 75 ? 1.15 : 1.0);
        const fx = -Math.sin(p.yaw);
        const fz = -Math.cos(p.yaw);

        p.vx += (fx * maxPoliceMs - p.vx) * Math.min(1, 2.4 * dt);
        p.vz += (fz * maxPoliceMs - p.vz) * Math.min(1, 2.4 * dt);

        p.x += p.vx * dt;
        p.z += p.vz * dt;

        // Colisão da viatura com prédios
        const r = 2.1;
        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          if (p.x + r > c.minX && p.x - r < c.maxX && p.z + r > c.minZ && p.z - r < c.maxZ) {
            const pL = (p.x + r) - c.minX;
            const pR = c.maxX - (p.x - r);
            const pT = (p.z + r) - c.minZ;
            const pB = c.maxZ - (p.z - r);
            const m = Math.min(pL, pR, pT, pB);
            if (m === pL) { p.x -= pL; p.vx *= -0.3; }
            else if (m === pR) { p.x += pR; p.vx *= -0.3; }
            else if (m === pT) { p.z -= pT; p.vz *= -0.3; }
            else { p.z += pB; p.vz *= -0.3; }
          }
        }
      }

      // Colisão entre Viatura Policial e Jogador
      if (dist < 3.65 && p.hitCooldown <= 0) {
        p.hitCooldown = 0.6;
        const nx = dx / (dist || 1);
        const nz = dz / (dist || 1);
        playerPhysics.x += nx * (3.75 - dist);
        playerPhysics.z += nz * (3.75 - dist);
        playerPhysics.vx = playerPhysics.vx * 0.65 + nx * 12;
        playerPhysics.vz = playerPhysics.vz * 0.65 + nz * 12;
        p.vx -= nx * 8;
        p.vz -= nz * 8;
        events.collisionPos = { x: (playerPhysics.x + p.x) * 0.5, z: (playerPhysics.z + p.z) * 0.5 };
        events.collisionStrength = 0.85;

        if (!this.chaseActive) {
          this.triggerChase(1);
          events.chaseStarted = true;
        }
      }

      // Gira rodas da viatura
      const spd = Math.hypot(p.vx, p.vz) || 14;
      for (const w of p.built.wheels) w.rotation.x -= (spd / 0.36) * dt;

      p.mesh.position.set(p.x, 0, p.z);
      p.mesh.rotation.y = p.yaw;
    }

    // 3. Regras de Progresso da Perseguição (Heat, Fuga e Captura)
    if (this.chaseActive) {
      this.chaseTimer += dt;
      // Sobe o nível Heat a cada 25 segundos de perseguição intensa
      const targetHeat = Math.min(5, 1 + Math.floor(this.chaseTimer / 25));
      if (targetHeat > this.heatLevel) {
        this.heatLevel = targetHeat;
        this.syncActivePoliceCount();
      }

      // Checa Fuga (nenhuma viatura a menos de 115m)
      if (this.nearestPoliceDist > 115) {
        this.evadeProgress = Math.min(1, this.evadeProgress + dt / 6.5);
        this.bustedProgress = Math.max(0, this.bustedProgress - dt * 0.5);
        if (this.evadeProgress >= 1) {
          events.escaped = true;
          events.escapeReward = this.heatLevel * 1500;
          this.stopChase();
        }
      } else {
        this.evadeProgress = Math.max(0, this.evadeProgress - dt * 0.45);
        // Checa Preso (Busted): viatura a menos de 13m e jogador quase parado (< 16 km/h)
        if (this.nearestPoliceDist < 13.5 && playerPhysics.speedKmh < 16) {
          this.bustedProgress = Math.min(1, this.bustedProgress + dt / 3.8);
          if (this.bustedProgress >= 1) {
            events.busted = true;
            this.stopChase();
          }
        } else {
          this.bustedProgress = Math.max(0, this.bustedProgress - dt * 0.45);
        }
      }
    }

    return events;
  }
}
