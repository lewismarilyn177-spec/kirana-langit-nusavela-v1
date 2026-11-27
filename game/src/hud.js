// HUD overlay and lit cockpit instruments: styled canvas gauges for altitude, speed, heading, plus mission bars.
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
      .gauges { position: absolute; left: 16px; bottom: 14px; display: flex; gap: 6px;
        background: linear-gradient(180deg, rgba(8, 22, 38, 0.55), rgba(8, 22, 38, 0.75));
        border: 1px solid rgba(120, 190, 220, 0.35); border-radius: 14px; padding: 10px 12px 6px;
        box-shadow: 0 6px 22px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 226, 170, 0.18); }
      .gauges canvas { filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.5)); }
      #flightbars { position: absolute; right: 20px; bottom: 24px; width: 190px;
        background: rgba(8, 22, 38, 0.55); border: 1px solid rgba(120, 190, 220, 0.35);
        border-radius: 12px; padding: 10px 12px; box-shadow: 0 6px 22px rgba(0, 0, 0, 0.45); }
      .bar { display: flex; align-items: center; margin-top: 6px; font-size: 12px; }
      .bar:first-child { margin-top: 0; }
      .bar span { width: 44px; color: #ffd23f; letter-spacing: 1px; }
      .track { flex: 1; height: 10px; background: rgba(6, 20, 34, 0.8); border: 1px solid #3fb0d8;
        border-radius: 5px; overflow: hidden; }
      .track i { display: block; height: 100%; background: linear-gradient(90deg, #ffb347, #ffd23f);
        border-radius: 5px; transition: width 0.2s linear; }
      #bar-fuel { background: linear-gradient(90deg, #23b86a, #4dff9d); }
      #bar-hull { background: linear-gradient(90deg, #b33517, #ff5f3c); }
      #readouts { position: absolute; top: 16px; left: 50%; transform: translateX(-50%); display: flex; gap: 10px; }
      #readouts b { background: linear-gradient(180deg, rgba(10, 26, 44, 0.8), rgba(6, 18, 32, 0.8));
        border: 1px solid rgba(120, 190, 220, 0.4); border-radius: 8px; color: #7dffe1;
        padding: 6px 14px; font-size: 15px; text-shadow: 0 0 8px #27e0b8; letter-spacing: 1px;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 226, 170, 0.15); }
      #missionline { position: absolute; top: 66px; left: 50%; transform: translateX(-50%);
        background: rgba(10, 26, 44, 0.62); border: 1px solid rgba(255, 210, 63, 0.35); border-radius: 7px;
        padding: 5px 16px; color: #ffd23f; font-size: 13px; letter-spacing: 2px; }
      #scoreline { position: absolute; top: 100px; left: 50%; transform: translateX(-50%); font-size: 13px;
        color: #ffe3b8; letter-spacing: 1px; text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6); }
      #banner { position: absolute; top: 34%; left: 50%; transform: translateX(-50%); font-size: 30px;
        color: #fff; text-shadow: 0 0 16px #ff9a3c, 0 2px 6px rgba(0, 0, 0, 0.6); letter-spacing: 2px; }
      #help { position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%); font-size: 11px; color: #e8cfa8;
        background: rgba(8, 22, 38, 0.5); border-radius: 7px; padding: 4px 10px;
        border: 1px solid rgba(120, 190, 220, 0.25); }`;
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
    // Bezel: dark face, warm rim, inner shadow.
    const face = ctx.createRadialGradient(c, c - 20, 10, c, c, 70);
    face.addColorStop(0, 'rgba(26, 48, 70, 0.92)');
    face.addColorStop(1, 'rgba(6, 16, 30, 0.92)');
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(c, c, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 216, 150, 0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(c, c, 66, 0, Math.PI * 2);
    ctx.stroke();
    const frac = Math.min(1, Math.max(0, (value - min) / (max - min)));
    const a0 = Math.PI * 0.75;
    const a1 = a0 + Math.PI * 1.5;
    // Tick marks every 1/8 of the sweep.
    ctx.strokeStyle = 'rgba(190, 225, 240, 0.55)';
    ctx.lineWidth = 2;
    for (let t = 0; t <= 8; t += 1) {
      const ta = a0 + Math.PI * 1.5 * (t / 8);
      const major = t % 4 === 0;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(ta) * (major ? 46 : 50), c + Math.sin(ta) * (major ? 46 : 50));
      ctx.lineTo(c + Math.cos(ta) * 58, c + Math.sin(ta) * 58);
      ctx.stroke();
    }
    // Value arc with glow.
    ctx.strokeStyle = glow;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(c, c, 54, a0, a0 + Math.PI * 1.5 * frac);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Needle with counterweight and hub cap.
    const na = a0 + Math.PI * 1.5 * frac;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c - Math.cos(na) * 12, c - Math.sin(na) * 12);
    ctx.lineTo(c + Math.cos(na) * 46, c + Math.sin(na) * 46);
    ctx.stroke();
    ctx.fillStyle = '#0c1520';
    ctx.beginPath();
    ctx.arc(c, c, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = glow;
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, c, c + 32);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#f4f9ff';
    ctx.fillText(String(Math.round(value)), c, c - 20);
  }
}

function compass(deg) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(deg / 45) % 8];
}
