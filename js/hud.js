import { CITY_CONFIG } from './city.js';
import { EVENT_DEFS } from './events.js';

export class HudController {
  constructor() {
    this.minimapCanvas = document.getElementById('minimap-canvas');
    this.mctx = this.minimapCanvas.getContext('2d');

    this.tachCanvas = document.getElementById('tach-canvas');
    this.tctx = this.tachCanvas.getContext('2d');

    this.speedEl = document.getElementById('hud-speed');
    this.gearEl = document.getElementById('hud-gear');
    this.nitroBarEl = document.getElementById('hud-nitro-fill');
    this.moneyEl = document.getElementById('hud-money');
    this.carNameEl = document.getElementById('hud-car-name');

    this.driftBoxEl = document.getElementById('drift-box');
    this.driftScoreEl = document.getElementById('drift-score');
    this.driftMultEl = document.getElementById('drift-mult');

    this.policeBoxEl = document.getElementById('police-box');
    this.policeHeatEl = document.getElementById('police-heat');
    this.policeStatusEl = document.getElementById('police-status');
    this.policeBarFillEl = document.getElementById('police-bar-fill');

    this.eventBoxEl = document.getElementById('event-box');
    this.eventTitleEl = document.getElementById('event-title');
    this.eventMetaEl = document.getElementById('event-meta');

    this.promptEl = document.getElementById('world-prompt');
    this.toastEl = document.getElementById('toast-banner');
    this.countdownEl = document.getElementById('countdown-banner');

    this.toastTimer = 0;
  }

  showToast(text, color = '#00d4ff', duration = 2.6) {
    this.toastEl.textContent = text;
    this.toastEl.style.borderColor = color;
    this.toastEl.style.color = color;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = duration;
  }

  setPrompt(text) {
    if (!text) {
      this.promptEl.classList.add('hidden');
    } else {
      this.promptEl.textContent = text;
      this.promptEl.classList.remove('hidden');
    }
  }

  setCountdown(val) {
    if (!val) {
      this.countdownEl.classList.add('hidden');
    } else {
      this.countdownEl.textContent = val;
      this.countdownEl.classList.remove('hidden');
    }
  }

  update(dt, time, state) {
    const { physics, save, carDef, trafficPolice, eventManager } = state;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.add('hidden');
    }

    // Dinheiro e Carro atual
    this.moneyEl.textContent = `R$ ${save.money.toLocaleString('pt-BR')}`;
    this.carNameEl.textContent = carDef.name;

    // Velocímetro e Marcha
    this.speedEl.textContent = Math.round(physics.speedKmh);
    this.gearEl.textContent = physics.gear === 0 ? 'R' : String(physics.gear);

    // Barra de Nitro NOS
    const nitroPct = Math.max(0, Math.min(100, (physics.nitro / physics.maxNitro) * 100));
    this.nitroBarEl.style.width = `${nitroPct}%`;
    this.nitroBarEl.classList.toggle('nitro-active', physics.nitroActive);

    // Tacômetro RPM em Canvas
    this.drawTachometer(physics.rpm, physics.nitroActive);

    // Drift Box
    if (physics.driftScoreCurrent > 40) {
      this.driftBoxEl.classList.remove('hidden');
      this.driftScoreEl.textContent = `+${Math.round(physics.driftScoreCurrent).toLocaleString('pt-BR')}`;
      this.driftMultEl.textContent = `x${physics.driftMultiplier}`;
    } else {
      this.driftBoxEl.classList.add('hidden');
    }

    // Perseguição Policial
    if (trafficPolice.chaseActive) {
      this.policeBoxEl.classList.remove('hidden');
      const stars = '★'.repeat(trafficPolice.heatLevel) + '☆'.repeat(5 - trafficPolice.heatLevel);
      this.policeHeatEl.textContent = `PERSEGUIÇÃO • HEAT ${stars}`;

      if (trafficPolice.bustedProgress > 0.05) {
        this.policeStatusEl.textContent = 'SENDO CERCADO! ACELERE!';
        this.policeBarFillEl.style.width = `${Math.round(trafficPolice.bustedProgress * 100)}%`;
        this.policeBarFillEl.style.background = '#ff2244';
      } else if (trafficPolice.evadeProgress > 0.02) {
        this.policeStatusEl.textContent = 'ESCAPANDO DA POLÍCIA...';
        this.policeBarFillEl.style.width = `${Math.round(trafficPolice.evadeProgress * 100)}%`;
        this.policeBarFillEl.style.background = '#00ff88';
      } else {
        this.policeStatusEl.textContent = 'POLÍCIA NA COLA! ABRA DISTÂNCIA!';
        this.policeBarFillEl.style.width = '100%';
        this.policeBarFillEl.style.background = Math.floor(time * 8) % 2 === 0 ? '#ff2244' : '#0088ff';
      }
    } else {
      this.policeBoxEl.classList.add('hidden');
    }

    // Caixa de Evento Ativo (Corrida / Drift)
    if (eventManager.activeEvent) {
      const ev = eventManager.activeEvent;
      this.eventBoxEl.classList.remove('hidden');
      this.eventTitleEl.textContent = ev.name;
      if (ev.type === 'drift') {
        const liveTotal = Math.round(
          eventManager.driftEventScore + physics.driftScoreCurrent * physics.driftMultiplier
        );
        this.eventMetaEl.innerHTML = `
          <span>PONTOS: <b>${liveTotal.toLocaleString('pt-BR')}</b> / ${ev.targetScore.toLocaleString('pt-BR')}</span>
          <span>TEMPO: <b>${Math.max(0, Math.ceil(eventManager.driftTimeLeft))}s</b></span>
        `;
      } else {
        const totalWps = ev.waypoints.length;
        const mins = Math.floor(eventManager.raceTime / 60);
        const secs = (eventManager.raceTime % 60).toFixed(1).padStart(4, '0');
        this.eventMetaEl.innerHTML = `
          <span>POS: <b>${eventManager.playerPosition}º / ${eventManager.rivals.length + 1}</b></span>
          <span>VOLTA: <b>${eventManager.currentLap}/${eventManager.totalLaps}</b></span>
          <span>CP: <b>${eventManager.currentWpIdx + 1}/${totalWps}</b></span>
          <span>TEMPO: <b>${mins}:${secs}</b></span>
        `;
      }
    } else {
      this.eventBoxEl.classList.add('hidden');
    }

    // Minimapa
    this.drawMinimap(time, physics, trafficPolice, eventManager);
  }

  drawTachometer(rpm, nitroActive) {
    const ctx = this.tctx;
    const w = this.tachCanvas.width;
    const h = this.tachCanvas.height;
    const cx = w * 0.5;
    const cy = h * 0.54;
    const r = w * 0.41;

    ctx.clearRect(0, 0, w, h);

    const startA = Math.PI * 0.78;
    const endA = Math.PI * 2.22;
    const rpmNorm = Math.max(0, Math.min(1, rpm / 9000));
    const curA = startA + (endA - startA) * rpmNorm;

    // Fundo do arco
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, endA);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Zona vermelha (7.5k..9k)
    const redA = startA + (endA - startA) * 0.80;
    ctx.beginPath();
    ctx.arc(cx, cy, r, redA, endA);
    ctx.strokeStyle = 'rgba(255, 34, 68, 0.35)';
    ctx.lineWidth = 11;
    ctx.stroke();

    // Arco preenchido conforme RPM
    const grad = ctx.createLinearGradient(0, h, w, 0);
    if (nitroActive) {
      grad.addColorStop(0, '#00aaff');
      grad.addColorStop(1, '#ffffff');
    } else {
      grad.addColorStop(0, '#00d4ff');
      grad.addColorStop(0.7, '#00ff99');
      grad.addColorStop(1, '#ff2244');
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, curA);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Marcações numéricas (1..9)
    ctx.fillStyle = 'rgba(220,235,255,0.68)';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 1; i <= 9; i++) {
      const a = startA + (endA - startA) * (i / 9);
      const tx = cx + Math.cos(a) * (r - 17);
      const ty = cy + Math.sin(a) * (r - 17);
      ctx.fillStyle = i >= 8 ? '#ff4466' : 'rgba(210,230,255,0.65)';
      ctx.fillText(String(i), tx, ty);
    }
  }

  drawMinimap(time, physics, trafficPolice, eventManager) {
    const ctx = this.mctx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const half = CITY_CONFIG.mapHalfSize;
    const scale = (w - 16) / (half * 2);

    const toMapX = x => w * 0.5 + x * scale;
    const toMapY = z => h * 0.5 + z * scale;

    ctx.clearRect(0, 0, w, h);

    // Fundo escuro radar
    ctx.fillStyle = 'rgba(6, 10, 22, 0.90)';
    ctx.fillRect(0, 0, w, h);

    // Avenidas da grade
    ctx.strokeStyle = 'rgba(75, 115, 165, 0.55)';
    ctx.lineWidth = Math.max(3, CITY_CONFIG.roadWidth * scale);
    for (const gx of CITY_CONFIG.gridLines) {
      const mx = toMapX(gx);
      ctx.beginPath();
      ctx.moveTo(mx, 8);
      ctx.lineTo(mx, h - 8);
      ctx.stroke();
    }
    for (const gz of CITY_CONFIG.gridLines) {
      const my = toMapY(gz);
      ctx.beginPath();
      ctx.moveTo(8, my);
      ctx.lineTo(w - 8, my);
      ctx.stroke();
    }

    // Borda do anel viário
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Marcador da Garagem (quadrado verde brilhante)
    const gx = toMapX(0);
    const gy = toMapY(12);
    ctx.fillStyle = '#00ff88';
    ctx.fillRect(gx - 4, gy - 4, 8, 8);

    // Eventos disponíveis (no modo livre)
    if (!eventManager.activeEvent) {
      for (const ev of EVENT_DEFS) {
        ctx.fillStyle = ev.cssColor;
        ctx.beginPath();
        ctx.arc(toMapX(ev.startTrigger.x), toMapY(ev.startTrigger.z), 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Checkpoint ativo pulsando durante corrida
      const wp = eventManager.getCurrentWaypoint();
      if (wp) {
        const pulse = 5 + Math.sin(time * 8) * 2;
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(toMapX(wp.x), toMapY(wp.z), pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rivais
      for (const r of eventManager.rivals) {
        ctx.fillStyle = '#ffaa00';
        ctx.beginPath();
        ctx.arc(toMapX(r.x), toMapY(r.z), 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Viaturas Policiais (piscando vermelho/azul)
    const sirenRed = Math.floor(time * 8) % 2 === 0;
    for (const p of trafficPolice.police) {
      if (!p.active) continue;
      ctx.fillStyle = trafficPolice.chaseActive
        ? (sirenRed ? '#ff2244' : '#0088ff')
        : 'rgba(130, 175, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(toMapX(p.x), toMapY(p.z), trafficPolice.chaseActive ? 4.2 : 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Jogador (seta direcional ciano brilhante)
    const px = toMapX(physics.x);
    const py = toMapY(physics.z);
    ctx.save();
    ctx.translate(px, py);
    // Frente do carro é (-sin(yaw), -cos(yaw)) -> em canvas 2D (-sin, -cos) corresponde a rotação -yaw
    ctx.rotate(-physics.yaw);
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
