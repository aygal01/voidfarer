// VOIDFARER — main game loop and state machine.
// A deep-survey vessel, the Kestrel, charts five star systems: fly with
// thrust and drift, land on worlds, survey, mine, trade, rescue crews,
// answer alien beacons and finish the 24-mission Grand Survey.

import { SHIP, SYSTEMS, UPGRADES, FUEL_PRICE, ORE_PRICE, MINE_YIELD, SURVEY_DATA, WARP_FUEL, RESCUE_COST, RESCUE_FUEL, SAVE_KEY, TIPS, FACTIONS, VIEW_W, VIEW_H } from './config.js';
import { mulberry32 } from './random.js';
import { createWorld, currentSystem, planetById, systemById, updateWorld, nearestPlanet, nearestAnomaly, spawnPirate, updatePirate, makeLaser, updateLasers, makeParticles, updateParticles } from './world.js';
import { checkMissions, activeMissions, missionList } from './missions.js';
import { createInput } from './input.js';
import * as render from './render.js';
import * as audio from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

function freshState() {
  return {
    screen: 'title',
    sol: 1,
    credits: 120,
    ore: 0,
    data: 0,
    artifacts: 0,
    fuelMax: SHIP.fuelMax,
    cargoMax: SHIP.cargoMax,
    hullMax: SHIP.hullMax,
    upgrades: { engine: 0, tank: 0, scanner: 0, cargo: 0, shield: 0 },
    ship: { x: 0, y: -700, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: SHIP.fuelMax, hull: SHIP.hullMax, laserAt: 0 },
    camera: { x: 0, y: -700 },
    world: createWorld(),
    lasers: [],
    enemyLasers: [],
    pirates: [],
    particles: [],
    log: [],
    missionsDone: [],
    surveyedSystems: [],
    surveyedCount: 0,
    visitedSystems: ['solara'],
    minedByPlanet: {},
    rescued: [],
    contacts: [],
    delivered: [],
    carrying: null,
    landedPlanet: null,
    landedTab: 'actions',
    landedMessage: '',
    objective: null,
    thrusting: false,
    pirateTimer: 40,
    tipIndex: 0,
    tipTimer: 0,
    gameOverReason: '',
    mouse: { x: 0, y: 0 },
    shot: null,
  };
}

let G = freshState();
let rng = mulberry32(20261204 + 7);

function log(text) {
  G.log.push({ sol: G.sol, text });
  if (G.log.length > 40) G.log.shift();
}

function derivedStats() {
  G.scanRange = SHIP.scanRange * (1 + 0.4 * G.upgrades.scanner);
  G.thrust = SHIP.thrust * (1 + 0.25 * G.upgrades.engine);
}

function saveGame() {
  try {
    const surveyed = [];
    for (const sys of G.world.systems) for (const p of sys.planets) if (p.surveyed) surveyed.push(p.id);
    const answered = [];
    for (const sys of G.world.systems) for (const a of sys.anomalies) if (a.answered) answered.push(a.id);
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      credits: G.credits, ore: G.ore, data: G.data, artifacts: G.artifacts,
      upgrades: G.upgrades, missionsDone: G.missionsDone,
      surveyedSystems: G.surveyedSystems, visitedSystems: G.visitedSystems,
      minedByPlanet: G.minedByPlanet, rescued: G.rescued, contacts: G.contacts,
      delivered: G.delivered, carrying: G.carrying, surveyed, answered,
      sol: G.sol, systemIndex: G.world.systemIndex,
      ship: { x: G.ship.x, y: G.ship.y, fuel: G.ship.fuel, hull: G.ship.hull },
    }));
  } catch {
    // Storage unavailable (private mode, hosted sandbox): the game plays on.
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const s = JSON.parse(raw);
    G.credits = s.credits; G.ore = s.ore; G.data = s.data; G.artifacts = s.artifacts;
    G.upgrades = s.upgrades; G.missionsDone = s.missionsDone || [];
    G.surveyedSystems = s.surveyedSystems || []; G.visitedSystems = s.visitedSystems || ['solara'];
    G.minedByPlanet = s.minedByPlanet || {}; G.rescued = s.rescued || []; G.contacts = s.contacts || [];
    G.delivered = s.delivered || []; G.carrying = s.carrying || null;
    G.sol = s.sol || 1;
    G.world.systemIndex = s.systemIndex || 0;
    for (const id of s.surveyed || []) {
      const p = planetById(G.world, id);
      if (p) { p.surveyed = true; p.mined = s.minedByPlanet[id] || 0; }
    }
    for (const id of s.answered || []) {
      for (const sys of G.world.systems) for (const a of sys.anomalies) if (a.id === id) a.answered = true;
    }
    G.ship.x = s.ship.x; G.ship.y = s.ship.y; G.ship.fuel = s.ship.fuel; G.ship.hull = s.ship.hull;
    G.camera.x = s.ship.x; G.camera.y = s.ship.y;
    G.surveyedCount = (s.surveyed || []).length;
    return true;
  } catch {
    return false;
  }
}

function missionCompleted(m) {
  const parts = [];
  if (m.reward.credits) parts.push(`+${m.reward.credits} cr`);
  if (m.reward.data) parts.push(`+${m.reward.data} data`);
  if (m.reward.artifacts) parts.push(`+${m.reward.artifacts} artifact`);
  log(`MISSION COMPLETE — ${m.title} (${parts.join(', ')})`);
  audio.playDiscovery();
  if (m.id === 'grand-survey') {
    G.screen = 'victory';
    audio.playFanfare();
  }
}

function checkAndReport() {
  const done = checkMissions(G);
  for (const m of done) missionCompleted(m);
  if (done.length) saveGame();
}

function setObjective() {
  const sys = currentSystem(G.world);
  // Prefer an unanswered beacon, then an unsurveyed world, then a mine target.
  const near = nearestAnomaly(sys, G.ship.x, G.ship.y);
  if (near.anomaly && near.dist < 2600) {
    G.objective = { x: near.anomaly.x, y: near.anomaly.y, label: near.anomaly.faction ? 'ANOMALY' : 'DISTRESS' };
    return;
  }
  for (const p of sys.planets) {
    if (!p.surveyed) {
      G.objective = { x: p.x, y: p.y, label: p.name.toUpperCase() };
      return;
    }
  }
  const mine = missionList().find((m) => m.type === 'mine' && !G.missionsDone.includes(m.id));
  if (mine) {
    const p = planetById(G.world, mine.target);
    if (p && p.system === sys.id) {
      G.objective = { x: p.x, y: p.y, label: p.name.toUpperCase() };
      return;
    }
  }
  G.objective = null;
}

function warpTo(systemId) {
  const sys = systemById(G.world, systemId);
  if (!sys) return;
  if (sys.id === G.world.systems[G.world.systemIndex].id) {
    G.screen = 'play';
    return;
  }
  if (G.ship.fuel < WARP_FUEL) {
    log('Warp failed — not enough fuel (needs 12).');
    audio.playAlarm();
    return;
  }
  G.ship.fuel -= WARP_FUEL;
  G.world.systemIndex = G.world.systems.indexOf(sys);
  G.ship.x = 0;
  G.ship.y = -1500;
  G.ship.vx = 0;
  G.ship.vy = 0;
  G.camera.x = G.ship.x;
  G.camera.y = G.ship.y;
  G.pirates = [];
  G.lasers = [];
  if (!G.visitedSystems.includes(sys.id)) {
    G.visitedSystems.push(sys.id);
    log(`Warped to ${sys.name}. ${sys.blurb}`);
  } else {
    log(`Warped to ${sys.name}.`);
  }
  G.particles.push(...makeParticles(G.ship.x, G.ship.y, '#8ab8ff', 30, 300));
  audio.playWarp();
  G.screen = 'play';
  checkAndReport();
  saveGame();
}

function landOn(planet) {
  G.landedPlanet = planet;
  G.landedTab = 'actions';
  G.landedMessage = '';
  G.screen = 'landed';
  G.ship.vx = 0;
  G.ship.vy = 0;
  audio.playThud();
  // Cargo pickup / delivery.
  const carrying = G.carrying;
  for (const m of missionList()) {
    if (m.type !== 'carry') continue;
    if (!carrying && m.from === planet.id && !G.delivered.includes(`${m.from}>${m.to}`)) {
      G.carrying = `${m.from}>${m.to}`;
      log(`Cargo loaded on ${planet.name}: deliver it to ${m.to.toUpperCase()}.`);
    }
    if (carrying === `${m.from}>${m.to}` && m.to === planet.id) {
      G.carrying = null;
      G.delivered.push(carrying);
      log(`Cargo delivered on ${planet.name}. The quartermaster pays up.`);
      audio.playCoin();
      checkAndReport();
    }
  }
}

function surveyPlanet(p) {
  if (p.surveyed) {
    G.landedMessage = `${p.name} is already surveyed.`;
    return;
  }
  p.surveyed = true;
  G.surveyedCount++;
  G.data += SURVEY_DATA;
  const sysId = p.system;
  if (!G.surveyedSystems.includes(sysId)) G.surveyedSystems.push(sysId);
  log(`Surveyed ${p.name}: ${p.blurb} (+${SURVEY_DATA} data)`);
  G.landedMessage = `Survey complete — +${SURVEY_DATA} data banked.`;
  audio.playDiscovery();
  checkAndReport();
  saveGame();
}

function minePlanet(p) {
  if (G.ore + MINE_YIELD > G.cargoMax) {
    G.landedMessage = 'Cargo hold is full — sell ore at a station first.';
    audio.playAlarm();
    return;
  }
  G.ore += MINE_YIELD;
  p.mined = (p.mined || 0) + MINE_YIELD;
  G.minedByPlanet[p.id] = (G.minedByPlanet[p.id] || 0) + MINE_YIELD;
  log(`Mined ${MINE_YIELD} ore on ${p.name} (hold ${Math.floor(G.ore)}/${G.cargoMax}).`);
  G.landedMessage = `Mined +${MINE_YIELD} ore.`;
  audio.playCoin();
  checkAndReport();
}

function sellOre() {
  if (G.ore < 1) {
    G.landedMessage = 'No ore to sell.';
    return;
  }
  const gain = Math.floor(G.ore) * ORE_PRICE;
  log(`Sold ${Math.floor(G.ore)} ore for ${gain} credits.`);
  G.credits += gain;
  G.ore = 0;
  G.landedMessage = `Sold ore — +${gain} credits.`;
  audio.playCoin();
  checkAndReport();
  saveGame();
}

function refuel() {
  const need = Math.ceil(G.fuelMax - G.ship.fuel);
  if (need <= 0) {
    G.landedMessage = 'Tanks are already full.';
    return;
  }
  const cost = need * FUEL_PRICE;
  if (G.credits < cost) {
    const afford = Math.floor(G.credits / FUEL_PRICE);
    if (afford <= 0) {
      G.landedMessage = 'Not enough credits for fuel.';
      audio.playAlarm();
      return;
    }
    G.ship.fuel += afford;
    G.credits -= afford * FUEL_PRICE;
    G.landedMessage = `Bought ${afford} fuel (all you could afford).`;
  } else {
    G.ship.fuel = G.fuelMax;
    G.credits -= cost;
    G.landedMessage = `Tanks full — ${cost} credits.`;
  }
  audio.playCoin();
  saveGame();
}

function buyUpgrade(id) {
  const p = G.landedPlanet;
  if (!p.station) {
    G.landedMessage = 'Upgrades are sold at station worlds only.';
    return;
  }
  const def = UPGRADES.find((u) => u.id === id);
  const lvl = G.upgrades[id];
  if (lvl >= 3) {
    G.landedMessage = `${def.name} is already maxed.`;
    return;
  }
  const next = def.levels[lvl];
  if (G.credits < next.cost) {
    G.landedMessage = `Need ${next.cost} credits for ${next.name}.`;
    audio.playAlarm();
    return;
  }
  G.credits -= next.cost;
  G.upgrades[id]++;
  if (id === 'tank') G.fuelMax = SHIP.fuelMax + 50 * G.upgrades.tank;
  if (id === 'cargo') G.cargoMax = SHIP.cargoMax + 40 * G.upgrades.cargo;
  if (id === 'shield') G.hullMax = SHIP.hullMax + 40 * G.upgrades.shield;
  derivedStats();
  log(`Installed ${next.name} (${next.desc}).`);
  G.landedMessage = `${next.name} installed!`;
  audio.playDiscovery();
  saveGame();
}

function answerAnomaly(an) {
  an.answered = true;
  if (an.faction) {
    const f = FACTIONS.find((x) => x.id === an.faction);
    G.contacts.push(an.faction);
    G.data += 10;
    log(`FIRST CONTACT — ${f.name}. ${f.text}`);
    G.artifacts += 1;
    log('The beacon leaves behind a strange artifact (+1 artifact).');
  } else {
    G.rescued.push(an.rescue);
    G.credits += 40;
    log(`Rescued the stranded crew near ${an.rescue.toUpperCase()}. They press 40 credits into your hand.`);
  }
  audio.playDiscovery();
  checkAndReport();
  saveGame();
}

function rescueTug() {
  if (G.credits < RESCUE_COST) {
    log('Rescue tug refused — not enough credits (needs 50).');
    audio.playAlarm();
    return;
  }
  G.credits -= RESCUE_COST;
  G.ship.fuel = Math.min(G.fuelMax, G.ship.fuel + RESCUE_FUEL);
  log(`Rescue tug arrives: +${RESCUE_FUEL} fuel, -${RESCUE_COST} credits.`);
  audio.playCoin();
}

function fireLaser() {
  if (G.ship.laserAt > 0) return;
  G.ship.laserAt = SHIP.laserCooldown;
  G.lasers.push(makeLaser(G.ship));
  audio.playLaser();
}

function damageHull(amount, reason) {
  G.ship.hull -= amount;
  audio.playThud();
  G.particles.push(...makeParticles(G.ship.x, G.ship.y, '#ff6a6a', 12, 160));
  if (G.ship.hull <= 0) {
    G.ship.hull = 0;
    G.gameOverReason = reason;
    G.screen = 'gameover';
    audio.playAlarm();
  }
}

function updatePlay(dt) {
  const ship = G.ship;
  const sys = currentSystem(G.world);
  updateWorld(G.world, dt);
  G.sol = 1 + Math.floor(G.world.time / 90);

  // Steering.
  let turning = 0;
  if (input.down('KeyA') || input.down('ArrowLeft')) turning -= 1;
  if (input.down('KeyD') || input.down('ArrowRight')) turning += 1;
  ship.angle += turning * SHIP.turnRate * dt;

  G.thrusting = false;
  if ((input.down('KeyW') || input.down('ArrowUp')) && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * G.thrust * dt;
    ship.vy += Math.sin(ship.angle) * G.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    G.thrusting = true;
    audio.startThrust();
  } else {
    audio.stopThrust();
  }
  if (input.down('KeyS') || input.down('ArrowDown')) {
    ship.vx *= Math.pow(0.4, dt);
    ship.vy *= Math.pow(0.4, dt);
  }
  // Gentle planet gravity inside 3 radii.
  for (const p of sys.planets) {
    const dx = p.x - ship.x;
    const dy = p.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < p.radius * 3 && d > p.radius) {
      const pull = 60 * (1 - d / (p.radius * 3));
      ship.vx += (dx / d) * pull * dt;
      ship.vy += (dy / d) * pull * dt;
    }
  }
  // Drag and speed cap.
  ship.vx *= Math.pow(0.995, dt * 60);
  ship.vy *= Math.pow(0.995, dt * 60);
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > SHIP.maxSpeed * (1 + 0.25 * G.upgrades.engine)) {
    ship.vx *= (SHIP.maxSpeed * (1 + 0.25 * G.upgrades.engine)) / sp;
    ship.vy *= (SHIP.maxSpeed * (1 + 0.25 * G.upgrades.engine)) / sp;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // World edge: soft bounce.
  if (Math.abs(ship.x) > 2500) { ship.x = Math.sign(ship.x) * 2500; ship.vx *= -0.5; }
  if (Math.abs(ship.y) > 2500) { ship.y = Math.sign(ship.y) * 2500; ship.vy *= -0.5; }

  // Camera follows.
  G.camera.x += (ship.x - G.camera.x) * Math.min(1, dt * 4);
  G.camera.y += (ship.y - G.camera.y) * Math.min(1, dt * 4);

  // Star heat: too close burns the hull.
  const starD = Math.hypot(ship.x, ship.y);
  if (starD < sys.starRadius + 30) {
    damageHull(20 * dt, 'The Kestrel flew into the star.');
    ship.vx += (ship.x / (starD || 1)) * 300 * dt;
    ship.vy += (ship.y / (starD || 1)) * 300 * dt;
  }

  // Asteroid collisions.
  for (const a of sys.asteroids) {
    const d = Math.hypot(ship.x - a.x, ship.y - a.y);
    if (d < a.radius + 16) {
      damageHull(12, 'An asteroid tore the Kestrel apart.');
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.vx = nx * 220;
      ship.vy = ny * 220;
      a.x -= nx * 30;
      a.y -= ny * 30;
      if (G.screen !== 'play') return;
    }
  }

  // Lasers.
  ship.laserAt = Math.max(0, ship.laserAt - dt);
  if (input.down('Space')) fireLaser();
  updateLasers(G.lasers, dt);
  for (let i = G.lasers.length - 1; i >= 0; i--) {
    const l = G.lasers[i];
    let hit = false;
    for (let j = sys.asteroids.length - 1; j >= 0; j--) {
      const a = sys.asteroids[j];
      if (Math.hypot(l.x - a.x, l.y - a.y) < a.radius + 4) {
        G.particles.push(...makeParticles(a.x, a.y, '#d8b06a', 14, 200));
        sys.asteroids.splice(j, 1);
        G.ore = Math.min(G.cargoMax, G.ore + 2);
        log('Asteroid cracked open — salvaged 2 ore.');
        hit = true;
        break;
      }
    }
    if (!hit) {
      for (let j = G.pirates.length - 1; j >= 0; j--) {
        const pir = G.pirates[j];
        if (Math.hypot(l.x - pir.x, l.y - pir.y) < pir.radius + 4) {
          pir.hull -= 12;
          G.particles.push(...makeParticles(pir.x, pir.y, '#ff9a5c', 10, 180));
          if (pir.hull <= 0) {
            G.particles.push(...makeParticles(pir.x, pir.y, '#ff6a6a', 24, 260));
            G.credits += 30;
            log(`${pir.name} destroyed — salvaged 30 credits.`);
            G.pirates.splice(j, 1);
          }
          hit = true;
          break;
        }
      }
    }
    if (hit) G.lasers.splice(i, 1);
  }

  // Pirates.
  G.pirateTimer -= dt;
  if (G.pirateTimer <= 0 && G.pirates.length < 2) {
    G.pirates.push(spawnPirate(G.world, rng));
    const pir = G.pirates[G.pirates.length - 1];
    log(`⚠ Pirate vessel on scope: ${pir.name}.`);
    audio.playAlarm();
    G.pirateTimer = 55 + rng() * 40;
  }
  for (let i = G.pirates.length - 1; i >= 0; i--) {
    const pir = G.pirates[i];
    const d = updatePirate(pir, ship, dt);
    if (d > 3200) {
      G.pirates.splice(i, 1);
      continue;
    }
    if (pir.fireAt <= 0 && d < 700) {
      pir.fireAt = 1.6 + rng();
      const ang = Math.atan2(ship.y - pir.y, ship.x - pir.x);
      G.enemyLasers.push({ x: pir.x, y: pir.y, vx: Math.cos(ang) * 420, vy: Math.sin(ang) * 420, life: 1.6 });
      audio.playLaser();
    }
    if (d < pir.radius + 16) {
      damageHull(15, `The pirate ${pir.name} rammed the Kestrel.`);
      if (G.screen !== 'play') return;
    }
  }
  updateLasers(G.enemyLasers, dt);
  for (let i = G.enemyLasers.length - 1; i >= 0; i--) {
    const l = G.enemyLasers[i];
    if (Math.hypot(l.x - ship.x, l.y - ship.y) < 18) {
      damageHull(8, 'Pirate fire overwhelmed the Kestrel.');
      G.enemyLasers.splice(i, 1);
      if (G.screen !== 'play') return;
    }
  }

  updateParticles(G.particles, dt);

  // Interact: land or answer a beacon.
  if (input.wasPressed('KeyE')) {
    const near = nearestAnomaly(sys, ship.x, ship.y);
    if (near.anomaly && near.dist < 220) {
      answerAnomaly(near.anomaly);
    } else {
      const { planet, gap } = nearestPlanet(sys, ship.x, ship.y);
      if (planet && gap < 90 && sp < 160) {
        landOn(planet);
      } else if (planet && gap < 90) {
        log(`Too fast to land on ${planet.name} — slow below 160 m/s.`);
      }
    }
  }
  if (input.wasPressed('KeyM')) G.screen = 'map';
  if (input.wasPressed('KeyP')) G.screen = 'paused';
  if (input.wasPressed('KeyQ')) {
    const m = audio.toggleMute();
    log(m ? 'Sound muted.' : 'Sound on.');
  }
  if (input.wasPressed('KeyR') && ship.fuel <= 1) rescueTug();

  setObjective();
  checkAndReport();
}

function updateLanded() {
  const p = G.landedPlanet;
  if (!p) {
    G.screen = 'play';
    return;
  }
  const zones = render.landedHitZones(G);
  for (const z of zones) {
    if (!input.clickedIn(z)) continue;
    audio.playClick();
    handleLandedButton(z);
  }
  if (input.wasPressed('Digit1') && G.landedTab === 'actions') surveyPlanet(p);
  if (input.wasPressed('Digit2') && G.landedTab === 'actions') minePlanet(p);
  if (input.wasPressed('Digit3') && G.landedTab === 'actions') sellOre();
  if (input.wasPressed('Digit4') && G.landedTab === 'actions') refuel();
  if (input.wasPressed('Digit5')) {
    if (p.station) {
      G.landedTab = 'upgrades';
      G.landedMessage = '';
    } else {
      G.landedMessage = 'Upgrades are sold at station worlds only.';
    }
  }
  if (input.wasPressed('Escape')) {
    if (G.landedTab === 'upgrades') G.landedTab = 'actions';
    else {
      G.screen = 'play';
      G.ship.y -= p.radius + 60;
      log(`Lifted off from ${p.name}.`);
      saveGame();
    }
  }
}

function handleLandedButton(z) {
  const p = G.landedPlanet;
  if (z.upgrade) {
    buyUpgrade(z.upgrade);
    return;
  }
  if (z.label.startsWith('SURVEY')) surveyPlanet(p);
  else if (z.label.startsWith('MINE')) minePlanet(p);
  else if (z.label.startsWith('SELL')) sellOre();
  else if (z.label.startsWith('REFUEL')) refuel();
  else if (z.label.startsWith('SHIP UPGRADES')) {
    if (p.station) G.landedTab = 'upgrades';
    else G.landedMessage = 'Upgrades are sold at station worlds only.';
  } else if (z.label.startsWith('BACK')) G.landedTab = 'actions';
  else if (z.label.startsWith('LAUNCH')) {
    G.screen = 'play';
    G.ship.y -= p.radius + 60;
    log(`Lifted off from ${p.name}.`);
    saveGame();
  }
}

function updateMap() {
  if (input.wasPressed('KeyM') || input.wasPressed('Escape')) {
    G.screen = 'play';
    return;
  }
  for (const z of render.mapHitZones(G)) {
    if (input.clickedIn(z)) {
      audio.playClick();
      warpTo(z.id);
      return;
    }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  G.mouse = input.mouse();
  G.tipTimer += dt;
  if (G.tipTimer > 8) {
    G.tipTimer = 0;
    G.tipIndex = (G.tipIndex + 1) % TIPS.length;
  }
  G.tip = TIPS[G.tipIndex];
  G.activeMissions = activeMissions(G);

  if (G.screen === 'title') {
    G.world.time += dt;
    if (input.wasPressed('Enter') || input.anyClick()) {
      audio.ensureAudio();
      audio.playClick();
      G.screen = 'play';
      log('Kestrel launches from Haven. The Reach is open.');
      log('First job: survey a world. Fly close, slow down, press E.');
    }
  } else if (G.screen === 'play') {
    updatePlay(dt);
  } else if (G.screen === 'map') {
    G.world.time += dt;
    updateMap();
  } else if (G.screen === 'landed') {
    G.world.time += dt;
    updateLanded();
  } else if (G.screen === 'paused') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) G.screen = 'play';
  } else if (G.screen === 'victory' || G.screen === 'gameover') {
    G.world.time += dt;
    if (input.wasPressed('KeyR')) {
      const keepLog = G.log.slice(-3);
      const keepMissions = G.missionsDone;
      G = freshState();
      G.log = keepLog;
      G.screen = 'play';
      log('A fresh Kestrel launches. The Reach waits.');
    }
  }

  // Draw.
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (G.screen === 'title') render.drawTitle(ctx, G);
  else if (G.screen === 'map') { render.drawMap(ctx, G); render.drawPanel(ctx, G); }
  else if (G.screen === 'landed') { render.drawLanded(ctx, G); render.drawPanel(ctx, G); }
  else if (G.screen === 'victory') render.drawVictory(ctx, G);
  else if (G.screen === 'gameover') render.drawGameOver(ctx, G);
  else if (G.screen === 'paused') { render.drawSpace(ctx, G); render.drawPanel(ctx, G); render.drawPaused(ctx, G); }
  else { render.drawSpace(ctx, G); render.drawPanel(ctx, G); }

  input.endFrame();
  requestAnimationFrame(frame);
}
frame.last = 0;

// Boot: continue a saved survey when one exists.
derivedStats();
const resumed = loadGame();
derivedStats();
if (resumed) {
  log('Welcome back, Captain. Survey resumed.');
} else {
  log('Kestrel ready on the pad at Haven.');
  log('Survey the Reach. Mind the fuel.');
}
// Screenshot mode (?shot=start|play|map|land) stages a deterministic scene.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  G.shot = shot;
  applyShot(G, shot);
  derivedStats();
}
requestAnimationFrame(frame);
