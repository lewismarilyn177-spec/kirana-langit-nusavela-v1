// HUD overlay and lit cockpit instruments: canvas gauges for altitude, speed, heading, plus mission bars.
import { PLANE } from './config.js';

export class Hud {
  constructor(document, canvasEl) {
    this.doc = document;
    this.el = document.createElement('div');
    this.el.id = 'hud';
    this.el.innerHTML = `
      <div class="gauges">
        <canvas id="gauge-asi" width="150" height="150"></canvas>
        <canvas id="gauge-alt" width="150" height="150"></canvas>
        <canvas id="gauge-hdg" width="150" height="150"></canvas>
      </div>
      <div id="flightbars">
        <div class="bar"><span>THR</span><div class="track"><i id="bar-thr"></i></div></div>
        <div class="bar"><span>FUEL</span><div class="track"><i id="bar-fuel"></i></div></div>
        <div class="bar"><span>HULL</span><div class="track"><i id="bar-hull"></i></div></div>
      </div>
      <div id="readouts">
        <b id="ro-alt">ALT 000</b><b id="ro-spd">SPD 000</b><b id="ro-hdg">HDG 000</b>
      </div>
      <div id="missionline">SOLAYA SKY WARDENS</div>
      <div id="scoreline"></div>
      <div id="banner"></div>
      <div id="help">Mouse steer &bull; Shift/Ctrl throttle &bull; F flaps &bull; B brake &bull; C camera &bull; M mute</div>`;
    document.body.appendChild(this.el);
    this.gaugeAsi = document.getElementById('gauge-asi');
    this.gaugeAlt = document.getElementById('gauge-alt');
    this.gaugeHdg = document.getElementById('gauge-hdg');
    this.roAlt = document.getElementById('ro-alt');
    this.roSpd = document.getElementById('ro-spd');
    this.roHdg = document.getElementById('ro-hdg');
    this.barThr = document.getElementById('bar-thr');
    this.barFuel = document.getElementById('bar-fuel');
    this.barHull = document.getElementById('bar-hull');
    this.missionLine = document.getElementById('missionline');
    this.scoreLine = document.getElementById('scoreline');
    this.banner = document.getElementById('banner');
    this.style = document.createElement('style');
    this.style.textContent = `
      #hud { position: fixed; inset: 0; pointer-events: none; font-family: 'Courier New', monospace; color: #d9f6ff; }
      .gauges { position: absolute; left: 18px; bottom: 16px; display: flex; gap: 8px; }
      #flightbars { position: absolute; right: 20px; bottom: 20px; width: 190px; }
      .bar { display: flex; align-items: center; margin-top: 6px; font-size: 12px; }
      .bar span { width: 44px; color: #ffd23f; }
      .track { flex: 1; height: 10px; background: rgba(6, 20, 34, 0.7); border: 1px solid #3fb0d8; }
      .track i { display: block; height: 100%; background: #ffd23f; }
      #bar-fuel { background: #4dff9d; } #bar-hull { background: #ff5f3c; }
      #readouts { position: absolute; top: 16px; left: 50%; transform: translateX(-50%); display: flex; gap: 18px; }
      #readouts b { background: rgba(4, 16, 30, 0.72); border: 1px solid #3fb0d8; color: #7dffe1;
        padding: 6px 12px; font-size: 15px; text-shadow: 0 0 8px #27e0b8; }
      #missionline { position: absolute; top: 66px; left: 50%; transform: translateX(-50%);
        background: rgba(4, 16, 30, 0.6); padding: 5px 14px; color: #ffd23f; font-size: 13px; letter-spacing: 1px; }
      #scoreline { position: absolute; top: 100px; left: 50%; transform: translateX(-50%); font-size: 13px; color: #d9f6ff; }
      #banner { position: absolute; top: 34%; left: 50%; transform: translateX(-50%); font-size: 30px;
        color: #fff; text-shadow: 0 0 16px #ff9a3c; letter-spacing: 2px; }
      #help { position: absolute; top: 12px; right: 16px; font-size: 11px; color: #9ec9dd; }`;
    document.head.appendChild(this.style);
    this.fuelShown = PLANE.fuelMax;
  }

  update(flight, mission, score, cameraMode) {
    this.drawGauge(this.gaugeAsi, 'AIR SPD', flight.speed, 0, 95, '#7dffe1');
    this.drawGauge(this.gaugeAlt, 'ALTITUDE', flight.altitude, 0, 1200, '#ffd23f');
    const hdgDeg = ((flight.euler ? -flight.euler.y : 0) * 180 / Math.PI + 360) % 360;
    this.drawGauge(this.gaugeHdg, 'HEADING', hdgDeg, 0, 360, '#ff9a6b');
    this.roAlt.textContent = `ALT ${Math.max(0, Math.round(flight.altitude))}`;
    this.roSpd.textContent = `SPD ${Math.round(flight.speed * 3.6)}`;
    this.roHdg.textContent = `HDG ${String(Math.round(hdgDeg)).padStart(3, '0')}° ${compass(hdgDeg)}`;
    this.barThr.style.width = `${Math.round(flight.throttle * 100)}%`;
    this.barFuel.style.width = `${Math.round((flight.fuel / PLANE.fuelMax) * 100)}%`;
    this.barHull.style.width = `${Math.round((flight.hull / PLANE.hullMax) * 100)}%`;
    this.missionLine.textContent = mission.label();
    this.scoreLine.textContent = `Score ${score} · ${cameraMode === 'cockpit' ? 'COCKPIT' : 'CHASE'} VIEW`;
  }

  say(text, ms) {
    this.banner.textContent = text;
    if (this.bannerTimer) clearTimeout(this.bannerTimer);
    if (ms) this.bannerTimer = setTimeout(() => { this.banner.textContent = ''; }, ms);
  }

  drawGauge(canvas, label, value, min, max, glow) {
    const ctx = canvas.getContext('2d');
    const c = canvas.width / 2;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(4, 18, 32, 0.78)';
    ctx.strokeStyle = glow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const frac = Math.min(1, Math.max(0, (value - min) / (max - min)));
    const a0 = Math.PI * 0.75;
    const a1 = a0 + Math.PI * 1.5 * frac;
    ctx.strokeStyle = glow;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(c, c, 54, a0, a1);
    ctx.stroke();
    ctx.shadowBlur = 0;
    const na = a0 + Math.PI * 1.5 * frac;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + Math.cos(na) * 46, c + Math.sin(na) * 46);
    ctx.stroke();
    ctx.fillStyle = glow;
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, c, c + 30);
    ctx.fillText(String(Math.round(value)), c, c - 18);
  }
}

function compass(deg) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(deg / 45) % 8];
}
