// All canvas drawing: the starfield, planets, ship, HUD, title screen,
// galaxy map, landed panel and end screens. Nothing here touches game
// logic; it only paints the state main.js owns.

import { VIEW_W, VIEW_H, PANEL_X, PANEL_W, SYSTEMS, UPGRADES, FUEL_PRICE, ORE_PRICE } from './config.js';
import { hashString, mulberry32 } from './random.js';
import { missionProgress } from './missions.js';

const FONT = "'Courier New', ui-monospace, monospace";

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, bold) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || '#16233a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = '#2c4a6e';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

// ---------- space view ----------

export function drawSpace(ctx, G) {
  const cam = G.camera;
  const sys = G.world.systems[G.world.systemIndex];
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, PANEL_X, VIEW_H);

  // Parallax starfield: two layers drift with the camera.
  for (let layer = 0; layer < 2; layer++) {
    const depth = layer === 0 ? 0.25 : 0.55;
    for (const s of sys.stars) {
      const sx = ((s.x * depth - cam.x * depth) % 1800 + 1800) % 1800 - 450;
      const sy = ((s.y * depth - cam.y * depth) % 1600 + 1600) % 1600 - 400;
      if (sx < -10 || sx > PANEL_X + 10 || sy < -10 || sy > VIEW_H + 10) continue;
      const tw = 0.6 + 0.4 * Math.sin(G.world.time * 1.5 + s.tw);
      ctx.globalAlpha = s.bright * tw * (layer === 0 ? 0.55 : 1);
      ctx.fillStyle = '#cfe0ff';
      ctx.fillRect(sx, sy, s.size, s.size);
    }
  }
  ctx.globalAlpha = 1;

  const toScreen = (x, y) => ({ x: x - cam.x + PANEL_X / 2, y: y - cam.y + VIEW_H / 2 });

  // The star, with glow.
  const star = toScreen(0, 0);
  const glow = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, sys.starRadius * 3.2);
  glow.addColorStop(0, sys.starColor);
  glow.addColorStop(0.25, sys.starColor + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(star.x, star.y, sys.starRadius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = sys.starColor;
  ctx.beginPath();
  ctx.arc(star.x, star.y, sys.starRadius, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, sys.name + ' STAR', star.x, star.y + sys.starRadius + 10, 12, '#ffd27a', 'center');

  // Anomaly beacons.
  for (const an of sys.anomalies) {
    const p = toScreen(an.x, an.y);
    const pulse = 1 + 0.25 * Math.sin(an.pulse);
    ctx.strokeStyle = an.faction ? '#7fe0e0' : '#ffd27a';
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = an.faction ? '#7fe0e0' : '#ffd27a';
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, an.faction ? '◆ ANOMALY BEACON' : '◆ DISTRESS BEACON', p.x, p.y + 24, 11, '#cfe0ff', 'center', true);
  }

  // Planets.
  for (const p of sys.planets) drawPlanet(ctx, p, toScreen(p.x, p.y), G);

  // Asteroids.
  for (const a of sys.asteroids) {
    const p = toScreen(a.x, a.y);
    if (p.x < -40 || p.x > PANEL_X + 40 || p.y < -40 || p.y > VIEW_H + 40) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#8a7a68';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rr = a.radius * (0.75 + 0.25 * Math.sin(a.seed + i * 2.3));
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a4a3a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Pirates.
  for (const pir of G.pirates) {
    const p = toScreen(pir.x, pir.y);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(pir.angle);
    ctx.fillStyle = '#c03a3a';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-14, -12);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    text(ctx, '☠ ' + pir.name, p.x, p.y - 30, 11, '#ff7a7a', 'center', true);
  }

  // Lasers.
  ctx.strokeStyle = '#ffe27a';
  ctx.lineWidth = 3;
  for (const l of G.lasers) {
    const p = toScreen(l.x, l.y);
    const tail = toScreen(l.x - l.vx * 0.03, l.y - l.vy * 0.03);
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  // Particles.
  for (const pt of G.particles) {
    const p = toScreen(pt.x, pt.y);
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawShip(ctx, G, toScreen(G.ship.x, G.ship.y));

  // Scan ring around the ship.
  const scanR = G.scanRange;
  const sp = toScreen(G.ship.x, G.ship.y);
  ctx.strokeStyle = 'rgba(127,224,224,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, scanR * 0.55, 0, Math.PI * 2);
  ctx.stroke();

  // Off-screen objective arrow.
  const target = G.objective;
  if (target) {
    const tp = toScreen(target.x, target.y);
    if (tp.x < 20 || tp.x > PANEL_X - 20 || tp.y < 20 || tp.y > VIEW_H - 20) {
      const cx = Math.max(30, Math.min(PANEL_X - 30, tp.x));
      const cy = Math.max(30, Math.min(VIEW_H - 30, tp.y));
      const ang = Math.atan2(tp.y - sp.y, tp.x - sp.x);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      text(ctx, target.label, cx, cy + 16, 11, '#ffd27a', 'center', true);
    }
  }

  // Low-fuel / hull warnings.
  if (G.ship.fuel <= 15 && G.screen === 'play') {
    text(ctx, '⚠ LOW FUEL — press R for rescue tug (50 cr)', PANEL_X / 2, 14, 14, '#ff9a5c', 'center', true);
  }
  if (G.ship.hull <= 30 && G.screen === 'play') {
    text(ctx, '⚠ HULL CRITICAL', PANEL_X / 2, 36, 14, '#ff6a6a', 'center', true);
  }

  // Bottom flight strip.
  ctx.fillStyle = 'rgba(4,8,16,0.85)';
  ctx.fillRect(0, VIEW_H - 34, PANEL_X, 34);
  const speed = Math.hypot(G.ship.vx, G.ship.vy);
  text(ctx, `VEL ${Math.round(speed)} m/s   ·   ${sys.name}   ·   SOL ${G.sol}   ·   W/S thrust · A/D turn · SPACE fire · E interact · M star map · P pause`, 12, VIEW_H - 24, 12, '#8fb0d8');
}

function drawPlanet(ctx, p, pos, G) {
  if (pos.x < -p.radius - 90 || pos.x > PANEL_X + p.radius + 90 || pos.y < -p.radius - 90 || pos.y > VIEW_H + p.radius + 90) return;
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(pos.x, pos.y, p.radius * 0.8, pos.x, pos.y, p.radius * 1.7);
  glow.addColorStop(0, p.color + '44');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, p.radius * 1.7, 0, Math.PI * 2);
  ctx.fill();
  // Body with a light-side gradient.
  const g = ctx.createRadialGradient(pos.x - p.radius * 0.4, pos.y - p.radius * 0.4, p.radius * 0.1, pos.x, pos.y, p.radius);
  g.addColorStop(0, lighten(p.color));
  g.addColorStop(1, p.color);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Deterministic craters / bands.
  const rng = mulberry32(hashString(p.id));
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const n = p.kind === 'gas' || p.kind === 'ocean' ? 0 : 5;
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() * p.radius * 0.7;
    ctx.beginPath();
    ctx.arc(pos.x + Math.cos(a) * r, pos.y + Math.sin(a) * r, p.radius * (0.08 + rng() * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.kind === 'gas' || p.kind === 'ringed') {
    ctx.strokeStyle = p.color + 'aa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, p.radius * 1.5, p.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (p.ring) {
    ctx.strokeStyle = '#d8c8ff88';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, p.radius * 1.7, p.radius * 0.5, -0.3, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name + status.
  const dist = Math.hypot(G.ship.x - p.x, G.ship.y - p.y);
  const inRange = dist < G.scanRange + p.radius;
  text(ctx, p.name.toUpperCase(), pos.x, pos.y - p.radius - 22, 13, '#ffffff', 'center', true);
  const tags = [];
  if (p.station) tags.push('STATION');
  if (p.surveyed) tags.push('SURVEYED ✓');
  if (inRange) tags.push(`ORE ${p.ore} · ${p.kind.toUpperCase()}`);
  if (tags.length) text(ctx, tags.join('  ·  '), pos.x, pos.y - p.radius - 6, 10, '#9fd8ff', 'center');
  if (inRange && dist < p.radius + 90) {
    text(ctx, '▼ PRESS E TO LAND ▼', pos.x, pos.y + p.radius + 12, 12, '#ffd27a', 'center', true);
  }
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 70);
  const g = Math.min(255, ((n >> 8) & 255) + 70);
  const b = Math.min(255, (n & 255) + 70);
  return `rgb(${r},${g},${b})`;
}

export function drawShip(ctx, G, pos) {
  const ship = G.ship;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(ship.angle);
  // Engine flame.
  if (G.thrusting) {
    const flick = 14 + Math.random() * 12;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.moveTo(-14, -3);
    ctx.lineTo(-14 - flick * 0.6, 0);
    ctx.lineTo(-14, 3);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept dart the player can recognise at a glance.
  ctx.fillStyle = '#dfe8f5';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6fb2';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-4, -6);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(6, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (G.upgrades.shield > 0) {
    ctx.strokeStyle = 'rgba(127,224,224,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 30, 0, Math.PI * 2);
    ctx.stroke();
  }
  text(ctx, 'KESTREL', pos.x, pos.y + 34, 10, '#cfe0ff', 'center');
}

// ---------- HUD side panel ----------

export function drawPanel(ctx, G) {
  ctx.fillStyle = '#0a1220';
  ctx.fillRect(PANEL_X, 0, PANEL_W, VIEW_H);
  ctx.fillStyle = '#13203a';
  ctx.fillRect(PANEL_X, 0, 2, VIEW_H);
  let y = 14;
  text(ctx, 'VOIDFARER', PANEL_X + 18, y, 20, '#ffd27a', 'left', true);
  text(ctx, 'KESTREL · DEEP SURVEY', PANEL_X + 18, y + 26, 11, '#8fb0d8');
  text(ctx, `${G.world.systems[G.world.systemIndex].name} SYSTEM`, PANEL_X + PANEL_W - 18, y + 4, 12, '#9fd8ff', 'right', true);
  text(ctx, `SOL ${G.sol} · ${G.world.time.toFixed(0)}s`, PANEL_X + PANEL_W - 18, y + 24, 11, '#8fb0d8', 'right');
  y += 56;

  // Resources.
  text(ctx, '— RESOURCES —', PANEL_X + 18, y, 12, '#7fe0e0', 'left', true);
  y += 22;
  const rows = [
    ['FUEL', `${Math.floor(G.ship.fuel)} / ${G.fuelMax}`, G.ship.fuel / G.fuelMax, '#ffb347'],
    ['HULL', `${Math.floor(G.ship.hull)} / ${G.hullMax}`, G.ship.hull / G.hullMax, '#7fe0a8'],
    ['CREDITS', `${Math.floor(G.credits)} cr`, null, '#ffd27a'],
    ['ORE', `${Math.floor(G.ore)} / ${G.cargoMax}`, G.ore / G.cargoMax, '#d8b06a'],
    ['DATA', `${Math.floor(G.data)}`, null, '#8ab8ff'],
    ['ARTIFACTS', `${G.artifacts}`, null, '#d4a0ff'],
  ];
  for (const [label, val, frac, color] of rows) {
    text(ctx, label, PANEL_X + 18, y, 13, '#cfe0ff', 'left', true);
    text(ctx, val, PANEL_X + PANEL_W - 18, y, 13, color, 'right', true);
    if (frac !== null) bar(ctx, PANEL_X + 18, y + 18, PANEL_W - 36, 6, frac, color);
    y += frac !== null ? 32 : 22;
  }
  y += 6;

  // Ship fit.
  text(ctx, '— SHIP FIT —', PANEL_X + 18, y, 12, '#7fe0e0', 'left', true);
  y += 22;
  const fitLine = (a, b) => `${a[0]} ${'●'.repeat(G.upgrades[a[1]])}${'○'.repeat(3 - G.upgrades[a[1]])}    ${b[0]} ${'●'.repeat(G.upgrades[b[1]])}${'○'.repeat(3 - G.upgrades[b[1]])}`;
  text(ctx, fitLine(['ENG', 'engine'], ['TANK', 'tank']), PANEL_X + 18, y, 12, '#cfe0ff');
  y += 18;
  text(ctx, fitLine(['SCAN', 'scanner'], ['CARGO', 'cargo']), PANEL_X + 18, y, 12, '#cfe0ff');
  y += 18;
  text(ctx, `SHIELD ${'●'.repeat(G.upgrades.shield)}${'○'.repeat(3 - G.upgrades.shield)}`, PANEL_X + 18, y, 12, '#cfe0ff');
  y += 26;

  // Missions.
  text(ctx, `— MISSIONS ${G.missionsDone.length}/24 —`, PANEL_X + 18, y, 12, '#7fe0e0', 'left', true);
  y += 22;
  const act = G.activeMissions.slice(0, 5);
  if (act.length === 0) text(ctx, 'All missions complete!', PANEL_X + 18, y, 12, '#7fe0a8');
  for (const m of act) {
    text(ctx, '▸ ' + m.title, PANEL_X + 18, y, 12, '#ffffff', 'left', true);
    y += 17;
    text(ctx, '   ' + missionProgress(m, G), PANEL_X + 18, y, 11, '#8fb0d8');
    y += 19;
  }
  y += 4;

  // Captain's log.
  text(ctx, '— CAPTAIN’S LOG —', PANEL_X + 18, y, 12, '#7fe0e0', 'left', true);
  y += 22;
  const entries = G.log.slice(-7);
  for (const e of entries) {
    const wrapped = wrapText(e.text, 44);
    text(ctx, `Sol ${e.sol} — ${wrapped[0]}`, PANEL_X + 18, y, 11, '#cfe0ff');
    y += 15;
    for (let i = 1; i < wrapped.length; i++) {
      text(ctx, wrapped[i], PANEL_X + 18, y, 11, '#cfe0ff');
      y += 15;
    }
  }
  // Progress to the Grand Survey.
  y = VIEW_H - 46;
  ctx.fillStyle = '#13203a';
  ctx.fillRect(PANEL_X + 18, y, PANEL_W - 36, 30);
  bar(ctx, PANEL_X + 18, y, PANEL_W - 36, 30, G.missionsDone.length / 24, '#7fe0a8');
  text(ctx, `GRAND SURVEY ${G.missionsDone.length}/24`, PANEL_X + PANEL_W / 2, y + 8, 12, '#04140a', 'center', true);
}

export function wrapText(str, width) {
  const words = str.split(' ');
  const lines = [''];
  for (const w of words) {
    if ((lines[lines.length - 1] + ' ' + w).trim().length > width) lines.push(w);
    else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim();
  }
  return lines;
}

// ---------- title screen ----------

export function drawTitle(ctx, G) {
  drawSpaceBackdrop(ctx, G);
  ctx.fillStyle = 'rgba(4,6,13,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'V O I D F A R E R', VIEW_W / 2, 150, 64, '#ffd27a', 'center', true);
  text(ctx, '— CHART THE SHATTERED REACH —', VIEW_W / 2, 228, 20, '#9fd8ff', 'center', true);
  text(ctx, 'Five star systems. Twenty-two worlds. Twenty-four missions.', VIEW_W / 2, 268, 16, '#cfe0ff', 'center');
  text(ctx, 'Survey, mine, trade, rescue, make first contact — and finish the Grand Survey.', VIEW_W / 2, 294, 16, '#cfe0ff', 'center');
  const blink = Math.sin(G.world.time * 3) > -0.2;
  if (blink) text(ctx, '▶  PRESS ENTER OR CLICK TO LAUNCH  ◀', VIEW_W / 2, 380, 22, '#7fe0a8', 'center', true);
  text(ctx, 'FLY  W/S thrust · A/D turn · SPACE fire laser · E land / interact · M star map · R rescue tug', VIEW_W / 2, 450, 14, '#8fb0d8', 'center');
  text(ctx, 'LAND  Survey for data · Mine for ore · Sell ore & buy fuel at stations · Buy ship upgrades', VIEW_W / 2, 476, 14, '#8fb0d8', 'center');
  text(ctx, 'WIN  Complete 20 of 24 missions to finish the Grand Survey.', VIEW_W / 2, 502, 14, '#8fb0d8', 'center');
  text(ctx, 'TIP: ' + G.tip, VIEW_W / 2, 560, 13, '#ffd27a', 'center');
  text(ctx, 'An original game. No network, no downloads — everything is drawn and sounded in this page.', VIEW_W / 2, 640, 12, '#5a7a9e', 'center');
  text(ctx, 'v1.0 · Kestrel deep-survey vessel · Save: local, automatic', VIEW_W / 2, 664, 12, '#5a7a9e', 'center');
}

function drawSpaceBackdrop(ctx, G) {
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const sys = G.world.systems[0];
  for (const s of sys.stars) {
    const sx = ((s.x % 1280) + 1280) % 1280;
    const sy = ((s.y % 800) + 800) % 800;
    ctx.globalAlpha = s.bright;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(sx, sy, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  const gx = VIEW_W / 2;
  const gy = VIEW_H / 2 + 40;
  const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, 320);
  glow.addColorStop(0, '#ffdf8a');
  glow.addColorStop(0.3, '#ffdf8a33');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(gx, gy, 320, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffdf8a';
  ctx.beginPath();
  ctx.arc(gx, gy, 110, 0, Math.PI * 2);
  ctx.fill();
}

// ---------- galaxy map ----------

export const MAP_ORIGIN = { x: 190, y: 130 };
export const MAP_SCALE = { x: 62, y: 52 };

export function mapPosition(sys) {
  return { x: MAP_ORIGIN.x + sys.mapX * 0.62, y: MAP_ORIGIN.y + sys.mapY * 0.52 };
}

export function mapHitZones(G) {
  return G.world.systems.map((sys) => {
    const p = mapPosition(sys);
    return { id: sys.id, x: p.x - 46, y: p.y - 46, w: 92, h: 92 };
  });
}

export function drawMap(ctx, G) {
  drawSpace(ctx, G);
  ctx.fillStyle = 'rgba(4,6,13,0.82)';
  ctx.fillRect(0, 0, PANEL_X, VIEW_H);
  text(ctx, 'STAR MAP — THE SHATTERED REACH', 40, 36, 22, '#ffd27a', 'left', true);
  text(ctx, 'Click a system to warp there · warp costs 12 fuel · ESC / M to close', 40, 66, 13, '#8fb0d8');
  // Routes between visited systems.
  const visited = G.visitedSystems;
  ctx.strokeStyle = 'rgba(127,224,224,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < visited.length; i++) {
    for (let j = i + 1; j < visited.length; j++) {
      const a = mapPosition(G.world.systems.find((s) => s.id === visited[i]));
      const b = mapPosition(G.world.systems.find((s) => s.id === visited[j]));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  for (const sys of G.world.systems) {
    const p = mapPosition(sys);
    const current = sys.id === G.world.systems[G.world.systemIndex].id;
    const seen = visited.includes(sys.id);
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 54);
    glow.addColorStop(0, sys.color + '66');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sys.starColor;
    ctx.beginPath();
    ctx.arc(p.x, p.y, current ? 22 : 16, 0, Math.PI * 2);
    ctx.fill();
    if (current) {
      ctx.strokeStyle = '#ffd27a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
      ctx.stroke();
    }
    text(ctx, sys.name, p.x, p.y + 34, 14, '#ffffff', 'center', true);
    text(ctx, sys.sub, p.x, p.y + 52, 11, '#8fb0d8', 'center');
    text(ctx, `${sys.planets.length} worlds${seen ? ' · charted' : ' · uncharted'}`, p.x, p.y + 68, 11, seen ? '#7fe0a8' : '#5a7a9e', 'center');
  }
  text(ctx, `Fuel ${Math.floor(G.ship.fuel)} — warp needs 12`, 40, VIEW_H - 60, 14, G.ship.fuel >= 12 ? '#7fe0a8' : '#ff6a6a', 'left', true);
}

// ---------- landed panel ----------

export function landedHitZones(G) {
  const zones = [];
  const bx = 300;
  const bw = 280;
  let by = 450;
  const labels = G.landedTab === 'upgrades'
    ? ['BACK TO PLANET', 'LAUNCH (ESC)']
    : ['SURVEY  [1]', 'MINE ORE  [2]', 'SELL ALL ORE  [3]', 'REFUEL FULL  [4]', 'SHIP UPGRADES  [5]', 'LAUNCH  [ESC]'];
  for (const label of labels) {
    zones.push({ label, x: bx, y: by, w: bw, h: 40 });
    by += 48;
  }
  if (G.landedTab === 'upgrades') {
    let uy = 300;
    for (const u of UPGRADES) {
      const lvl = G.upgrades[u.id];
      if (lvl < 3) zones.push({ label: 'BUY ' + u.levels[lvl].name, upgrade: u.id, x: 620, y: uy, w: 300, h: 34 });
      uy += 44;
    }
  }
  return zones;
}

export function drawLanded(ctx, G) {
  // A dim starfield backdrop, not the live space view: the panel must stay
  // readable and the planet portrait must be the only planet on screen.
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, PANEL_X, VIEW_H);
  const sys = G.world.systems[G.world.systemIndex];
  for (const s of sys.stars) {
    const sx = ((s.x % 900) + 900) % 900;
    const sy = ((s.y % 800) + 800) % 800;
    ctx.globalAlpha = s.bright * 0.8;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(sx, sy, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  const p = G.landedPlanet;
  ctx.fillStyle = 'rgba(4,6,13,0.55)';
  ctx.fillRect(0, 0, PANEL_X, VIEW_H);
  // Planet portrait.
  const cx = 180;
  const cy = 220;
  const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 150);
  glow.addColorStop(0, p.color + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(cx, cy, 84, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.arc(cx - 20, cy - 18, 22, 0, Math.PI * 2);
  ctx.arc(cx + 26, cy + 22, 16, 0, Math.PI * 2);
  ctx.fill();

  text(ctx, p.name.toUpperCase(), 300, 120, 30, '#ffffff', 'left', true);
  text(ctx, `${p.kind.toUpperCase()} WORLD · ${G.world.systems[G.world.systemIndex].name} SYSTEM`, 300, 158, 13, '#9fd8ff');
  text(ctx, p.blurb, 300, 186, 14, '#cfe0ff');
  text(ctx, p.surveyed ? '✓ Surveyed — data banked' : 'Unsurveyed — survey it for data', 300, 214, 13, p.surveyed ? '#7fe0a8' : '#ffd27a');
  text(ctx, `Ore mined here: ${p.mined} · Ore value: ${p.ore}/10`, 300, 240, 13, '#cfe0ff');
  if (p.station) text(ctx, '★ STATION WORLD — trade and upgrades available', 300, 268, 13, '#7fe0a8', 'left', true);
  if (G.carrying) {
    const m = G.carrying.split('>');
    text(ctx, `Cargo aboard: deliver to ${m[1].toUpperCase()}`, 300, 296, 13, '#ffd27a');
  }

  if (G.landedTab === 'upgrades') {
    text(ctx, '— SHIP UPGRADES —', 620, 270, 14, '#7fe0e0', 'left', true);
    let uy = 300;
    for (const u of UPGRADES) {
      const lvl = G.upgrades[u.id];
      text(ctx, `${u.name}: ${'●'.repeat(lvl)}${'○'.repeat(3 - lvl)}`, 620, uy, 13, '#cfe0ff', 'left', true);
      if (lvl < 3) {
        const next = u.levels[lvl];
        text(ctx, `${next.name} — ${next.cost} cr · ${next.desc}`, 620, uy + 18, 11, '#8fb0d8');
      } else {
        text(ctx, 'MAXED', 620, uy + 18, 11, '#7fe0a8');
      }
      uy += 44;
    }
  } else {
    text(ctx, '— PLANET ACTIONS —', 300, 330, 14, '#7fe0e0', 'left', true);
    text(ctx, 'Survey: +12 data, once per world.   Mine: +6 ore per dig.', 300, 356, 12, '#8fb0d8');
    text(ctx, `Sell ore: ${ORE_PRICE} cr each.   Refuel: ${FUEL_PRICE} cr per unit.`, 300, 378, 12, '#8fb0d8');
    text(ctx, 'Upgrades are sold at station worlds only.', 300, 400, 12, '#8fb0d8');
  }

  // Buttons.
  for (const z of landedHitZones(G)) {
    const hover = G.mouse.x >= z.x && G.mouse.x <= z.x + z.w && G.mouse.y >= z.y && G.mouse.y <= z.y + z.h;
    ctx.fillStyle = hover ? '#2a4a72' : '#16233a';
    roundRect(ctx, z.x, z.y, z.w, z.h, 6);
    ctx.fill();
    ctx.strokeStyle = '#2c4a6e';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, z.label, z.x + z.w / 2, z.y + 12, 13, '#ffffff', 'center', true);
  }
  if (G.landedMessage) text(ctx, G.landedMessage, 300, 748, 14, '#ffd27a');
}

// ---------- end screens ----------

export function drawVictory(ctx, G) {
  drawSpaceBackdrop(ctx, G);
  ctx.fillStyle = 'rgba(4,6,13,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '★ THE GRAND SURVEY IS COMPLETE ★', VIEW_W / 2, 180, 34, '#ffd27a', 'center', true);
  text(ctx, 'Twenty missions done. The Reach is charted, and the Kestrel comes home a legend.', VIEW_W / 2, 240, 16, '#cfe0ff', 'center');
  const stats = [
    `Missions completed: ${G.missionsDone.length} / 24`,
    `Worlds surveyed: ${G.surveyedCount} / 22`,
    `Systems charted: ${G.visitedSystems.length} / 5`,
    `First contacts: ${G.contacts.length} / 3`,
    `Credits earned: ${Math.floor(G.credits)} · Data: ${Math.floor(G.data)} · Artifacts: ${G.artifacts}`,
    `Time in the Reach: ${Math.floor(G.world.time / 60)} min ${Math.floor(G.world.time % 60)} s`,
  ];
  stats.forEach((s, i) => text(ctx, s, VIEW_W / 2, 300 + i * 30, 15, '#ffffff', 'center'));
  text(ctx, 'Press R to fly again, or keep exploring — the Reach is yours.', VIEW_W / 2, 540, 15, '#7fe0a8', 'center');
}

export function drawGameOver(ctx, G) {
  drawSpaceBackdrop(ctx, G);
  ctx.fillStyle = 'rgba(10,4,6,0.75)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'THE KESTREL IS LOST', VIEW_W / 2, 220, 40, '#ff6a6a', 'center', true);
  text(ctx, G.gameOverReason || 'Her hull gave out among the stars.', VIEW_W / 2, 290, 16, '#cfe0ff', 'center');
  text(ctx, `Missions completed: ${G.missionsDone.length} / 24 · Systems charted: ${G.visitedSystems.length} / 5`, VIEW_W / 2, 340, 15, '#ffffff', 'center');
  text(ctx, 'Press R to launch a fresh survey.', VIEW_W / 2, 400, 16, '#7fe0a8', 'center');
}

export function drawPaused(ctx, G) {
  ctx.fillStyle = 'rgba(4,6,13,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '— PAUSED —', VIEW_W / 2, 340, 34, '#ffffff', 'center', true);
  text(ctx, 'P to resume · Q to mute', VIEW_W / 2, 400, 15, '#8fb0d8', 'center');
}

// Re-exported so main.js can read the current system name cheaply.
export function systemName(G) {
  return SYSTEMS[G.world.systemIndex].name;
}
