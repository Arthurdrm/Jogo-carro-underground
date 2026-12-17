import * as THREE from '../vendor/three/three.module.min.js';
import { buildPlayerCarMesh } from './car-builder.js';

export const EVENT_DEFS = [
  {
    id: 'sprint_bayview',
    name: 'Sprint de Bayview',
    type: 'sprint',
    color: 0x00d4ff,
    cssColor: '#00d4ff',
    reward: 4500,
    desc: 'Corrida de rua pelas avenidas principais contra Supra, RX-7 e Charger.',
    startTrigger: { x: -75, z: 75 },
    startYaw: Math.PI * 0.5, // Indo para Oeste
    laps: 1,
    rivals: ['supra_mk4', 'rx7_fd', 'charger_rt'],
    waypoints: [
      { x: -225, z: 75 },
      { x: -375, z: 75 },
      { x: -375, z: -75 },
      { x: -375, z: -225 },
      { x: -225, z: -225 },
      { x: -75, z: -225 },
      { x: 75, z: -225 },
      { x: 225, z: -225 },
      { x: 225, z: -75 },
      { x: 225, z: 75 },
      { x: 75, z: 75 },
    ],
  },
  {
    id: 'circuit_neon',
    name: 'Circuito Neon Downtown',
    type: 'circuit',
    color: 0xff22aa,
    cssColor: '#ff22aa',
    reward: 6500,
    desc: '2 voltas intensas ao redor do centro iluminado de Bayview.',
    startTrigger: { x: 75, z: -75 },
    startYaw: 0, // Indo para Norte (-Z)
    laps: 2,
    rivals: ['supra_mk4', 'eclipse_gsx', 'm3_gtr'],
    waypoints: [
      { x: 75, z: -225 },
      { x: -75, z: -225 },
      { x: -225, z: -225 },
      { x: -225, z: -75 },
      { x: -225, z: 75 },
      { x: -225, z: 225 },
      { x: -75, z: 225 },
      { x: 75, z: 225 },
      { x: 225, z: 225 },
      { x: 225, z: 75 },
      { x: 225, z: -75 },
      { x: 75, z: -75 },
    ],
  },
  {
    id: 'drift_king',
    name: 'Desafio Drift King',
    type: 'drift',
    color: 0xff8800,
    cssColor: '#ff8800',
    reward: 5000,
    duration: 75,
    targetScore: 18000,
    desc: 'Faça o máximo de pontos de Drift em 75 segundos (Meta: 18.000 pts).',
    startTrigger: { x: -75, z: 225 },
    startYaw: -Math.PI * 0.5, // Indo para Leste (+X)
    waypoints: [],
    rivals: [],
  },
];

export class EventManager {
  constructor(scene) {
    this.scene = scene;
    this.activeEvent = null;
    this.state = 'idle'; // idle | countdown | racing | finished
    this.countdownTimer = 0;
    this.raceTime = 0;

    // Progresso de corrida
    this.currentWpIdx = 0;
    this.currentLap = 1;
    this.totalLaps = 1;
    this.playerPosition = 1;
    this.driftEventScore = 0;
    this.driftTimeLeft = 0;

    this.rivals = [];
    this.worldTriggers = [];
    this.checkpointGroup = new THREE.Group();
    this.scene.add(this.checkpointGroup);

    // Seta 3D de GPS acima do carro durante corridas
    this.gpsArrow = this.createGpsArrow();
    this.gpsArrow.visible = false;
    this.scene.add(this.gpsArrow);

    this.buildWorldTriggers();
  }

  createGpsArrow() {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0x00eeff });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 6), mat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.z = -0.65;
    group.add(cone);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.9), mat);
    shaft.position.z = 0.25;
    group.add(shaft);
    return group;
  }

  buildWorldTriggers() {
    for (const ev of EVENT_DEFS) {
      const group = new THREE.Group();
      group.position.set(ev.startTrigger.x, 0, ev.startTrigger.z);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(4.8, 5.7, 36),
        new THREE.MeshBasicMaterial({
          color: ev.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      group.add(ring);

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(5.0, 5.0, 6.5, 24, 1, true),
        new THREE.MeshBasicMaterial({
          color: ev.color,
          transparent: true,
          opacity: 0.06,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      pillar.position.y = 3.25;
      group.add(pillar);

      this.scene.add(group);
      this.worldTriggers.push({ def: ev, group, ring });
    }
  }

  setTriggersVisible(visible) {
    for (const t of this.worldTriggers) t.group.visible = visible;
  }

  getNearbyTrigger(px, pz) {
    if (this.activeEvent) return null;
    for (const t of this.worldTriggers) {
      const d = Math.hypot(px - t.def.startTrigger.x, pz - t.def.startTrigger.z);
      if (d < 10) return t.def;
    }
    return null;
  }

  startEvent(eventId, playerPhysics, playerCarId) {
    const def = EVENT_DEFS.find(e => e.id === eventId);
    if (!def) return null;

    this.cancelEvent();
    this.activeEvent = def;
    this.state = 'countdown';
    this.countdownTimer = 3.2;
    this.raceTime = 0;
    this.currentWpIdx = 0;
    this.currentLap = 1;
    this.totalLaps = def.laps || 1;
    this.driftEventScore = 0;
    this.driftTimeLeft = def.duration || 75;

    this.setTriggersVisible(false);

    // Posiciona jogador na largada
    playerPhysics.reset(def.startTrigger.x, def.startTrigger.z, def.startYaw);

    if (def.type === 'sprint' || def.type === 'circuit') {
      // Spawna rivais na grade de largada (evitando repetir o mesmo carro do jogador se possível)
      const fallbackCars = ['supra_mk4', 'rx7_fd', 'charger_rt', 'eclipse_gsx', 'm3_gtr', 'skyline_r34'];
      const fx = -Math.sin(def.startYaw);
      const fz = -Math.cos(def.startYaw);
      const rx = Math.cos(def.startYaw);
      const rz = -Math.sin(def.startYaw);

      def.rivals.forEach((carId, idx) => {
        const chosenId = carId === playerCarId
          ? fallbackCars.find(id => id !== playerCarId && !def.rivals.includes(id)) || carId
          : carId;

        const built = buildPlayerCarMesh(chosenId);
        // Alinhamento 2x2 na largada
        const lateralOff = (idx % 2 === 0 ? 1 : -1) * 4.2;
        const backOff = (idx < 2 ? 1 : 7.5);
        const sx = def.startTrigger.x - fx * backOff + rx * lateralOff;
        const sz = def.startTrigger.z - fz * backOff + rz * lateralOff;

        built.root.position.set(sx, 0, sz);
        built.root.rotation.y = def.startYaw;
        this.scene.add(built.root);

        this.rivals.push({
          id: chosenId,
          name: built.carDef.name,
          built,
          x: sx,
          z: sz,
          yaw: def.startYaw,
          speed: 0,
          baseTopSpeed: 54 + idx * 3.8, // ~195 a 225 km/h (competitivo e divertido!)
          wpIdx: 0,
          lap: 1,
          finished: false,
          finishTime: 0,
        });
      });

      this.buildActiveCheckpointMesh();
      this.gpsArrow.visible = true;
    }

    return def;
  }

  buildActiveCheckpointMesh() {
    while (this.checkpointGroup.children.length > 0) {
      this.checkpointGroup.remove(this.checkpointGroup.children[0]);
    }
    if (!this.activeEvent || !this.activeEvent.waypoints.length) return;

    const wp = this.activeEvent.waypoints[this.currentWpIdx];
    const isFinal =
      this.currentWpIdx === this.activeEvent.waypoints.length - 1 &&
      this.currentLap === this.totalLaps;
    const col = isFinal ? 0x00ff66 : this.activeEvent.color;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(8.2, 10.2, 32),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(wp.x, 0.14, wp.z);
    this.checkpointGroup.add(ring);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 8.8, 30, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    beam.position.set(wp.x, 15, wp.z);
    this.checkpointGroup.add(beam);
  }

  cancelEvent() {
    for (const r of this.rivals) {
      this.scene.remove(r.built.root);
    }
    this.rivals = [];
    while (this.checkpointGroup.children.length > 0) {
      this.checkpointGroup.remove(this.checkpointGroup.children[0]);
    }
    this.gpsArrow.visible = false;
    this.activeEvent = null;
    this.state = 'idle';
    this.setTriggersVisible(true);
  }

  addDriftPoints(pts) {
    if (this.activeEvent && this.activeEvent.type === 'drift' && this.state === 'racing') {
      this.driftEventScore += pts;
    }
  }

  update(dt, time, playerPhysics) {
    // Anima os marcadores no mundo livre
    for (const t of this.worldTriggers) {
      if (t.group.visible) {
        t.ring.rotation.z = time * 1.1;
      }
    }

    if (!this.activeEvent) return null;

    if (this.state === 'countdown') {
      this.countdownTimer -= dt;
      // Mantém carro parado durante contagem regressiva 3..2..1
      playerPhysics.vx = 0;
      playerPhysics.vz = 0;
      if (this.countdownTimer <= 0) {
        this.state = 'racing';
        return { type: 'race_go' };
      }
      return { type: 'countdown', value: Math.ceil(this.countdownTimer) };
    }

    if (this.state !== 'racing') return null;
    this.raceTime += dt;

    // MODO DRIFT
    if (this.activeEvent.type === 'drift') {
      this.driftTimeLeft -= dt;
      if (this.driftTimeLeft <= 0) {
        this.state = 'finished';
        const totalScore = Math.round(
          this.driftEventScore + playerPhysics.driftScoreCurrent * playerPhysics.driftMultiplier
        );
        const won = totalScore >= this.activeEvent.targetScore;
        const reward = won
          ? this.activeEvent.reward + Math.round((totalScore - this.activeEvent.targetScore) * 0.12)
          : Math.round(totalScore * 0.08);
        const res = {
          type: 'event_finished',
          eventType: 'drift',
          eventName: this.activeEvent.name,
          won,
          score: totalScore,
          targetScore: this.activeEvent.targetScore,
          reward,
        };
        this.cancelEvent();
        return res;
      }
      return null;
    }

    // MODO CORRIDA (Sprint / Circuito)
    const wps = this.activeEvent.waypoints;
    const currentWp = wps[this.currentWpIdx];

    // Atualiza seta GPS flutuante sobre o carro do jogador
    this.gpsArrow.visible = true;
    this.gpsArrow.position.set(playerPhysics.x, 3.1 + Math.sin(time * 5) * 0.18, playerPhysics.z);
    const angleToWp = Math.atan2(-(currentWp.x - playerPhysics.x), -(currentWp.z - playerPhysics.z));
    this.gpsArrow.rotation.y = angleToWp;

    // Verifica passagem do jogador pelo checkpoint atual
    const distToWp = Math.hypot(playerPhysics.x - currentWp.x, playerPhysics.z - currentWp.z);
    let checkpointHit = false;
    if (distToWp < 15.5) {
      checkpointHit = true;
      this.currentWpIdx++;
      if (this.currentWpIdx >= wps.length) {
        if (this.currentLap < this.totalLaps) {
          this.currentLap++;
          this.currentWpIdx = 0;
          this.buildActiveCheckpointMesh();
        } else {
          // Jogador terminou a corrida!
          this.state = 'finished';
          const pos = this.playerPosition;
          const mult = pos === 1 ? 1.0 : pos === 2 ? 0.55 : pos === 3 ? 0.3 : 0.15;
          const reward = Math.round(this.activeEvent.reward * mult);
          const res = {
            type: 'event_finished',
            eventType: this.activeEvent.type,
            eventName: this.activeEvent.name,
            won: pos === 1,
            position: pos,
            totalRacers: this.rivals.length + 1,
            time: this.raceTime,
            reward,
          };
          this.cancelEvent();
          return res;
        }
      } else {
        this.buildActiveCheckpointMesh();
      }
    }

    // Atualiza IA dos Rivais
    const playerProgress = this.computeProgress(this.currentLap, this.currentWpIdx, playerPhysics.x, playerPhysics.z, wps);
    let aheadCount = 0;

    for (const r of this.rivals) {
      if (!r.finished) {
        const targetWp = wps[r.wpIdx];
        const dx = targetWp.x - r.x;
        const dz = targetWp.z - r.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 14) {
          r.wpIdx++;
          if (r.wpIdx >= wps.length) {
            if (r.lap < this.totalLaps) {
              r.lap++;
              r.wpIdx = 0;
            } else {
              r.finished = true;
              r.finishTime = this.raceTime;
            }
          }
        }

        const desiredYaw = Math.atan2(-dx, -dz);
        let diff = desiredYaw - r.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        r.yaw += Math.max(-3.6 * dt, Math.min(3.6 * dt, diff));

        // Rubber-banding suave para manter disputas emocionantes estilo NFSU2
        const rivalProg = this.computeProgress(r.lap, r.wpIdx, r.x, r.z, wps);
        const turnSlow = Math.max(0.58, 1 - Math.abs(diff) * 0.55);
        let desiredSpeed = r.baseTopSpeed * turnSlow;
        if (rivalProg < playerProgress - 0.6) desiredSpeed *= 1.18;
        else if (rivalProg > playerProgress + 0.8) desiredSpeed *= 0.84;

        r.speed += (desiredSpeed - r.speed) * Math.min(1, 2.2 * dt);
        r.x += -Math.sin(r.yaw) * r.speed * dt;
        r.z += -Math.cos(r.yaw) * r.speed * dt;

        // Colisão suave rival <-> jogador
        const pdx = playerPhysics.x - r.x;
        const pdz = playerPhysics.z - r.z;
        const pdist = Math.hypot(pdx, pdz);
        if (pdist < 3.6 && pdist > 0.01) {
          const nx = pdx / pdist;
          const nz = pdz / pdist;
          playerPhysics.x += nx * (3.65 - pdist) * 0.5;
          playerPhysics.z += nz * (3.65 - pdist) * 0.5;
          r.x -= nx * (3.65 - pdist) * 0.5;
          r.z -= nz * (3.65 - pdist) * 0.5;
        }

        r.built.root.position.set(r.x, 0, r.z);
        r.built.root.rotation.y = r.yaw;
        r.built.updateWheels(Math.max(-1, Math.min(1, diff * 1.5)), r.speed, dt);
        r.built.setNitroActive(rivalProg < playerProgress - 0.5, time);
      }

      const rivalProgFinal = r.finished
        ? 99999 - r.finishTime
        : this.computeProgress(r.lap, r.wpIdx, r.x, r.z, wps);
      if (rivalProgFinal > playerProgress) aheadCount++;
    }

    this.playerPosition = aheadCount + 1;

    if (checkpointHit) {
      return { type: 'checkpoint' };
    }
    return null;
  }

  computeProgress(lap, wpIdx, x, z, wps) {
    const wp = wps[Math.min(wpIdx, wps.length - 1)];
    const dist = Math.hypot(wp.x - x, wp.z - z);
    return (lap - 1) * wps.length + wpIdx - dist / 400;
  }

  getCurrentWaypoint() {
    if (!this.activeEvent || !this.activeEvent.waypoints.length) return null;
    return this.activeEvent.waypoints[this.currentWpIdx];
  }
}
