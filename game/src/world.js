// World simulation: the five systems, their orbiting planets, asteroid
// belts, anomaly beacons, pirates, lasers and particles. One system is
// "live" at a time; warping swaps the live system.

import { SYSTEMS, ANOMALIES, PIRATE_NAMES, WORLD_R, GAME_SEED } from './config.js';
import { mulberry32, range, pick } from './random.js';

export function createWorld() {
  const rng = mulberry32(GAME_SEED);
  const systems = SYSTEMS.map((sys) => {
    const planets = sys.planets.map((p) => ({
      ...p,
      system: sys.id,
      x: Math.cos(p.angle) * p.orbit,
      y: Math.sin(p.angle) * p.orbit,
      surveyed: false,
      mined: 0,
    }));
    const asteroids = [];
    const beltCount = sys.id === 'kethra' ? 26 : sys.id === 'maw' ? 22 : 14;
    for (let i = 0; i < beltCount; i++) {
      const a = range(rng, 0, Math.PI * 2);
      const r = range(rng, 1350, 1750);
      asteroids.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        vx: range(rng, -18, 18),
        vy: range(rng, -18, 18),
        radius: range(rng, 10, 26),
        spin: range(rng, -1, 1),
        rot: range(rng, 0, Math.PI * 2),
        seed: Math.floor(rng() * 1000),
      });
    }
    // Background stars for this system, in world space.
    const stars = [];
    for (let i = 0; i < 260; i++) {
      stars.push({
        x: range(rng, -WORLD_R, WORLD_R),
        y: range(rng, -WORLD_R, WORLD_R),
        size: range(rng, 0.6, 2.2),
        bright: range(rng, 0.3, 1),
        tw: range(rng, 0, Math.PI * 2),
      });
    }
    const anomalies = ANOMALIES.filter((a) => a.system === sys.id).map((a) => ({
      ...a,
      answered: false,
      pulse: range(rng, 0, Math.PI * 2),
    }));
    return { ...sys, planets, asteroids, stars, anomalies };
  });
  return { systems, systemIndex: 0, time: 0 };
}

export function currentSystem(world) {
  return world.systems[world.systemIndex];
}

export function systemById(world, id) {
  return world.systems.find((s) => s.id === id);
}

export function planetById(world, id) {
  for (const sys of world.systems) {
    const p = sys.planets.find((pl) => pl.id === id);
    if (p) return p;
  }
  return null;
}

export function allPlanets(world) {
  return world.systems.flatMap((s) => s.planets);
}

export function updateWorld(world, dt) {
  world.time += dt;
  const sys = currentSystem(world);
  for (const p of sys.planets) {
    p.angle += p.speed * dt;
    p.x = Math.cos(p.angle) * p.orbit;
    p.y = Math.sin(p.angle) * p.orbit;
  }
  for (const a of sys.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    const d = Math.hypot(a.x, a.y);
    if (d > WORLD_R + 200) {
      // Wrap the rock back into the belt instead of losing it.
      a.x *= -0.9;
      a.y *= -0.9;
    }
  }
  for (const an of sys.anomalies) an.pulse += dt * 2;
}

export function spawnPirate(world, rngState) {
  const sys = currentSystem(world);
  const a = rngState() * Math.PI * 2;
  const r = 1500 + rngState() * 600;
  return {
    name: pick(rngState, PIRATE_NAMES),
    x: Math.cos(a) * r,
    y: Math.sin(a) * r,
    vx: 0,
    vy: 0,
    angle: 0,
    hull: 30,
    radius: 18,
    fireAt: 2 + rngState() * 2,
  };
}

export function updatePirate(pirate, ship, dt) {
  const dx = ship.x - pirate.x;
  const dy = ship.y - pirate.y;
  const d = Math.hypot(dx, dy) || 1;
  const want = Math.atan2(dy, dx);
  let diff = want - pirate.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  pirate.angle += Math.max(-1.8 * dt, Math.min(1.8 * dt, diff));
  const speed = d > 260 ? 120 : 40;
  pirate.vx += Math.cos(pirate.angle) * speed * dt;
  pirate.vy += Math.sin(pirate.angle) * speed * dt;
  pirate.vx *= 0.99;
  pirate.vy *= 0.99;
  pirate.x += pirate.vx * dt;
  pirate.y += pirate.vy * dt;
  pirate.fireAt -= dt;
  return d;
}

export function makeLaser(ship) {
  return {
    x: ship.x + Math.cos(ship.angle) * 26,
    y: ship.y + Math.sin(ship.angle) * 26,
    vx: Math.cos(ship.angle) * 620 + ship.vx,
    vy: Math.sin(ship.angle) * 620 + ship.vy,
    life: 0.9,
  };
}

export function updateLasers(lasers, dt) {
  for (let i = lasers.length - 1; i >= 0; i--) {
    const l = lasers[i];
    l.x += l.vx * dt;
    l.y += l.vy * dt;
    l.life -= dt;
    if (l.life <= 0) lasers.splice(i, 1);
  }
}

export function makeParticles(x, y, color, count, speed) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.6, max: 1.1, color, size: 1.5 + Math.random() * 2.5 });
  }
  return parts;
}

export function updateParticles(parts, dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) parts.splice(i, 1);
  }
}

export function nearestPlanet(sys, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of sys.planets) {
    const d = Math.hypot(p.x - x, p.y - y) - p.radius;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { planet: best, gap: bestD };
}

export function nearestAnomaly(sys, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const a of sys.anomalies) {
    if (a.answered) continue;
    const d = Math.hypot(a.x - x, a.y - y);
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return { anomaly: best, dist: bestD };
}
