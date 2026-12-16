import { CITY_CONFIG } from './city.js';

/**
 * Física arcade inspirada em Need for Speed Underground 2:
 * - Resposta ágil no teclado e controle
 * - Drift controlável com Espaço (freio de mão) ou curvas em alta velocidade
 * - Nitro NOS recarregável com Drift, Near Miss e Alta Velocidade
 * - Marchas 1..6 + RPM + Detecção de troca de marcha (para som de turbo/blow-off)
 */
export class CarPhysics {
  constructor() {
    this.x = 0;
    this.z = 75;
    this.yaw = Math.PI * 0.5; // Apontando para Oeste (-X) na avenida central
    this.vx = 0;
    this.vz = 0;
    this.yawRate = 0;

    this.speedMs = 0;
    this.speedKmh = 0;
    this.forwardSpeed = 0;
    this.lateralSpeed = 0;

    this.steer = 0;          // -1 (direita) a +1 (esquerda)
    this.throttle = 0;
    this.brake = 0;
    this.handbrake = false;

    this.nitro = 100;        // 0..100
    this.maxNitro = 100;
    this.nitroActive = false;

    this.gear = 1;
    this.prevGear = 1;
    this.rpm = 1100;
    this.justShiftedUp = false;
    this.justReleasedThrottle = false;
    this.wasThrottling = false;

    this.isDrifting = false;
    this.driftAngleDeg = 0;
    this.driftScoreCurrent = 0;
    this.driftMultiplier = 1;
    this.driftTimer = 0;

    this.pitchTilt = 0;      // Inclinação frente/trás (aceleração/frenagem)
    this.rollTilt = 0;       // Inclinação lateral nas curvas

    this.radius = 2.05;
    this.lastImpactStrength = 0;
    this.lastImpactPos = null;
  }

  reset(x, z, yaw) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.vx = 0;
    this.vz = 0;
    this.yawRate = 0;
    this.speedMs = 0;
    this.speedKmh = 0;
    this.forwardSpeed = 0;
    this.lateralSpeed = 0;
    this.steer = 0;
    this.gear = 1;
    this.prevGear = 1;
    this.rpm = 1100;
    this.isDrifting = false;
    this.driftScoreCurrent = 0;
    this.driftMultiplier = 1;
    this.driftTimer = 0;
    this.nitroActive = false;
  }

  getEffectiveStats(carDef, upgrades) {
    const engLvl = upgrades?.engine || 0;
    const trbLvl = upgrades?.turbo || 0;
    const nosLvl = upgrades?.nitro || 0;
    const tirLvl = upgrades?.tires || 0;

    const topSpeedKmh = carDef.stats.topSpeed + engLvl * 16 + trbLvl * 8;
    const accel = (22.5 * carDef.stats.accel) * (1 + engLvl * 0.11 + trbLvl * 0.14);
    const handling = carDef.stats.handling * (1 + tirLvl * 0.10);
    const driftBonus = carDef.stats.drift * (1 + tirLvl * 0.08);
    const nitroPower = carDef.stats.nitroPower * (1 + nosLvl * 0.14);
    const nitroCapacity = 100 + nosLvl * 25;

    return { topSpeedKmh, accel, handling, driftBonus, nitroPower, nitroCapacity };
  }

  update(dt, input, carDef, upgrades, colliders) {
    dt = Math.min(dt, 0.05);
    this.lastImpactStrength = 0;
    this.lastImpactPos = null;
    this.justShiftedUp = false;
    this.justReleasedThrottle = false;

    const stats = this.getEffectiveStats(carDef, upgrades);
    this.maxNitro = stats.nitroCapacity;
    if (this.nitro > this.maxNitro) this.nitro = this.maxNitro;

    // Direções locais do carro (frente = -Z quando yaw=0)
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);

    // Decomposição da velocidade atual em frente e lateral
    let fwd = this.vx * fx + this.vz * fz;
    let lat = this.vx * rx + this.vz * rz;

    // Input suavizado de direção
    const targetSteer = (input.left ? 1 : 0) - (input.right ? 1 : 0) + (input.analogSteer || 0);
    const clampedTargetSteer = Math.max(-1, Math.min(1, targetSteer));
    const steerSpeed = clampedTargetSteer !== 0 ? 7.8 : 10.5;
    this.steer += (clampedTargetSteer - this.steer) * Math.min(1, steerSpeed * dt);

    this.throttle = input.up ? 1 : 0;
    this.brake = input.down ? 1 : 0;
    this.handbrake = !!input.handbrake;

    // Detecta soltar o acelerador em alto RPM (som blow-off valve do turbo!)
    if (this.wasThrottling && !this.throttle && this.rpm > 5200 && fwd > 16) {
      this.justReleasedThrottle = true;
    }
    this.wasThrottling = this.throttle > 0.2;

    // Nitro NOS
    const wantsNitro = !!input.nitro && this.nitro > 1.5 && (this.throttle > 0 || fwd > 5);
    this.nitroActive = wantsNitro;
    if (this.nitroActive) {
      this.nitro = Math.max(0, this.nitro - 26 * dt);
    }

    // Velocidade máxima em m/s (com boost de nitro)
    const baseMaxMs = stats.topSpeedKmh / 3.6;
    const maxMs = this.nitroActive ? baseMaxMs * (1.22 * Math.sqrt(stats.nitroPower)) : baseMaxMs;

    // Aceleração e frenagem
    let accelForce = 0;
    if (this.throttle > 0) {
      // Curva de torque arcade forte nas baixas e médias velocidades
      const speedRatio = Math.max(0, fwd / maxMs);
      const torqueCurve = Math.max(0.28, 1.25 - speedRatio * 0.92);
      accelForce += stats.accel * torqueCurve * this.throttle;
      if (this.nitroActive) {
        accelForce += 22.0 * stats.nitroPower;
      }
    }

    if (this.brake > 0) {
      if (fwd > 1.5) {
        accelForce -= 38.0 * this.brake; // Freio forte
      } else {
        accelForce -= 14.5 * this.brake; // Marcha ré
      }
    }

    if (this.handbrake) {
      accelForce -= Math.sign(fwd) * Math.min(Math.abs(fwd) * 2.2, 13.5);
    }

    // Arrasto aerodinâmico e resistência de rolamento
    const drag = 0.0042 * fwd * Math.abs(fwd) + 0.35 * fwd;
    fwd += (accelForce - drag) * dt;

    // Limites de velocidade (frente e ré)
    if (fwd > maxMs) fwd += (maxMs - fwd) * Math.min(1, 5 * dt);
    if (fwd < -24) fwd = -24;

    // Parada suave quando muito devagar sem acelerar
    if (this.throttle === 0 && this.brake === 0 && Math.abs(fwd) < 0.4 && Math.abs(lat) < 0.4) {
      fwd *= 0.85;
      lat *= 0.85;
    }

    // Esterçamento e Drift!
    const speedFactor = Math.min(1, Math.abs(fwd) / 9.0);
    const highSpeedSteerDamp = 1 / (1 + Math.abs(fwd) * 0.011);
    const reverseSign = fwd >= -0.3 ? 1 : -1;

    // No handbrake ou curva fechada em alta velocidade, o carro entra em drift suave
    const driftTrigger = this.handbrake || (Math.abs(this.steer) > 0.65 && Math.abs(lat) > 4.2 && fwd > 16);
    const turnRate = (driftTrigger ? 3.15 : 2.55) * stats.handling * highSpeedSteerDamp;
    const targetYawRate = this.steer * turnRate * speedFactor * reverseSign;

    this.yawRate += (targetYawRate - this.yawRate) * Math.min(1, (driftTrigger ? 6.5 : 11.0) * dt);
    this.yaw += this.yawRate * dt;

    // Recalcula eixos após rotação para projetar a inércia lateral (derrapagem real!)
    const nfx = -Math.sin(this.yaw);
    const nfz = -Math.cos(this.yaw);
    const nrx = Math.cos(this.yaw);
    const nrz = -Math.sin(this.yaw);

    // Reconstrói velocidade no mundo a partir do frame anterior + nova aceleração
    const worldVx = fx * fwd + rx * lat;
    const worldVz = fz * fwd + rz * lat;

    // Reprojeta no novo eixo do carro
    let newFwd = worldVx * nfx + worldVz * nfz;
    let newLat = worldVx * nrx + worldVz * nrz;

    // Aderência lateral: baixa no freio de mão/drift para deslizar bonito, alta andando reto!
    const lateralGrip = this.handbrake
      ? 1.55 / stats.driftBonus
      : (Math.abs(newLat) > 5.0 && Math.abs(this.steer) > 0.35)
        ? 3.1 / stats.driftBonus
        : 7.4 * stats.handling;

    newLat *= Math.exp(-lateralGrip * dt);

    // Pequeno empurrão de tração traseira durante drift acelerando (permite manter o drift longo!)
    if (this.throttle > 0 && Math.abs(newLat) > 3.2 && newFwd > 12) {
      newFwd += 3.5 * dt;
    }

    // Atualiza vetor de velocidade final
    this.vx = nfx * newFwd + nrx * newLat;
    this.vz = nfz * newFwd + nrz * newLat;
    this.forwardSpeed = newFwd;
    this.lateralSpeed = newLat;
    this.speedMs = Math.hypot(this.vx, this.vz);
    this.speedKmh = this.speedMs * 3.6;

    // Move o carro
    this.x += this.vx * dt;
    this.z += this.vz * dt;

    // Colisão com limites da cidade (Anel Viário)
    const bound = CITY_CONFIG.mapHalfSize - 4.0;
    if (this.x < -bound) {
      this.x = -bound;
      this.handleWallImpact(1, 0);
    } else if (this.x > bound) {
      this.x = bound;
      this.handleWallImpact(-1, 0);
    }
    if (this.z < -bound) {
      this.z = -bound;
      this.handleWallImpact(0, 1);
    } else if (this.z > bound) {
      this.z = bound;
      this.handleWallImpact(0, -1);
    }

    // Colisão AABB contra prédios (rápida e com deslizamento suave)
    const r = this.radius;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (
        this.x + r > c.minX &&
        this.x - r < c.maxX &&
        this.z + r > c.minZ &&
        this.z - r < c.maxZ
      ) {
        const penLeft = (this.x + r) - c.minX;
        const penRight = c.maxX - (this.x - r);
        const penTop = (this.z + r) - c.minZ;
        const penBottom = c.maxZ - (this.z - r);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);

        if (minPen === penLeft) {
          this.x -= penLeft;
          this.handleWallImpact(-1, 0);
        } else if (minPen === penRight) {
          this.x += penRight;
          this.handleWallImpact(1, 0);
        } else if (minPen === penTop) {
          this.z -= penTop;
          this.handleWallImpact(0, -1);
        } else {
          this.z += penBottom;
          this.handleWallImpact(0, 1);
        }
      }
    }

    // Detecção de Drift & Pontuação
    const slipRad = this.speedMs > 5 ? Math.atan2(Math.abs(this.lateralSpeed), Math.abs(this.forwardSpeed) + 0.1) : 0;
    this.driftAngleDeg = slipRad * (180 / Math.PI);
    const driftingNow = this.speedKmh > 42 && this.driftAngleDeg > 14 && this.forwardSpeed > 5;

    let bankedDriftPoints = 0;
    if (driftingNow) {
      this.isDrifting = true;
      this.driftTimer = 1.6;
      const pts = (this.driftAngleDeg * 1.45 + this.speedKmh * 0.42) * dt * 10;
      this.driftScoreCurrent += pts;
      this.driftMultiplier = Math.min(5, 1 + Math.floor(this.driftScoreCurrent / 1200));
      // Recarrega Nitro fazendo drift!
      this.addNitro(11.5 * dt);
    } else {
      this.isDrifting = false;
      if (this.driftTimer > 0) {
        this.driftTimer -= dt;
        if (this.driftTimer <= 0 && this.driftScoreCurrent > 150) {
          bankedDriftPoints = Math.round(this.driftScoreCurrent * this.driftMultiplier);
          this.driftScoreCurrent = 0;
          this.driftMultiplier = 1;
        }
      } else {
        this.driftScoreCurrent = 0;
        this.driftMultiplier = 1;
      }
    }

    // Recarga passiva leve de nitro andando muito rápido (> 180 km/h)
    if (!this.nitroActive && this.speedKmh > 175) {
      this.addNitro(2.8 * dt);
    }

    // Marchas automáticas (1..6) e RPM
    const absKmh = Math.abs(this.forwardSpeed) * 3.6;
    let newGear = 1;
    if (this.forwardSpeed < -1.0) {
      newGear = 0; // Ré
    } else if (absKmh < 55) newGear = 1;
    else if (absKmh < 105) newGear = 2;
    else if (absKmh < 158) newGear = 3;
    else if (absKmh < 215) newGear = 4;
    else if (absKmh < 275) newGear = 5;
    else newGear = 6;

    if (newGear > this.gear && this.gear > 0) {
      this.justShiftedUp = true;
    }
    this.prevGear = this.gear;
    this.gear = newGear;

    const gearBounds = [0, 55, 105, 158, 215, 275, Math.max(345, stats.topSpeedKmh + 55)];
    let targetRpm = 1100;
    if (newGear === 0) {
      targetRpm = 1400 + Math.min(1, absKmh / 65) * 4800;
    } else {
      const low = gearBounds[newGear - 1];
      const high = gearBounds[newGear];
      const t = Math.max(0, Math.min(1, (absKmh - low) / Math.max(10, high - low)));
      targetRpm = 2200 + t * 6500 + (this.nitroActive ? 450 : 0);
      if (newGear === 1 && absKmh < 8) {
        targetRpm = 1100 + this.throttle * 2600;
      }
    }
    this.rpm += (targetRpm - this.rpm) * Math.min(1, 14 * dt);

    // Inclinação visual da suspensão (pitch & roll)
    const targetPitch = (this.throttle * 0.032 + (this.nitroActive ? 0.025 : 0)) - (this.brake * 0.045);
    const targetRoll = -this.steer * Math.min(1, this.speedKmh / 140) * 0.065;
    this.pitchTilt += (targetPitch - this.pitchTilt) * Math.min(1, 8 * dt);
    this.rollTilt += (targetRoll - this.rollTilt) * Math.min(1, 8 * dt);

    return { bankedDriftPoints };
  }

  handleWallImpact(nx, nz) {
    const dot = this.vx * nx + this.vz * nz;
    if (dot < 0) {
      const strength = Math.abs(dot);
      // Rebote arcade suave + preservação de deslizamento tangencial
      this.vx -= (1.35) * dot * nx;
      this.vz -= (1.35) * dot * nz;
      // Reduz um pouco a velocidade apenas em batidas fortes
      this.vx *= 0.88;
      this.vz *= 0.88;

      if (strength > 5) {
        this.lastImpactStrength = Math.min(1, strength / 30);
        this.lastImpactPos = { x: this.x - nx * 1.4, z: this.z - nz * 1.4 };
        // Batida forte zera drift atual
        if (strength > 14) {
          this.driftScoreCurrent = 0;
          this.driftMultiplier = 1;
        }
      }
    }
  }

  addNitro(amount) {
    this.nitro = Math.min(this.maxNitro, this.nitro + amount);
  }
}
