// Screenshot staging (?shot=start|play|map|land): puts the game into a
// deterministic, good-looking state for each screenshot. These states are
// built from the same data and code paths as normal play — a staged save,
// not a mock render.

import { planetById, systemById, makeParticles } from './world.js';

function seedLog(G, entries) {
  G.log = entries.map((text, i) => ({ sol: 1 + Math.floor(i / 3), text }));
}

function seedResources(G, res) {
  G.credits = res.credits;
  G.ore = res.ore;
  G.data = res.data;
  G.artifacts = res.artifacts;
  G.ship.fuel = res.fuel;
  G.ship.hull = res.hull;
}

export function applyShot(G, shot) {
  G.world.time = 120;
  G.sol = 2;
  G.pirateTimer = 999;
  if (shot === 'start') {
    G.screen = 'title';
    G.tipIndex = 0;
    return;
  }

  if (shot === 'play') {
    // Mid-survey in Veyl, closing on the ringed giant Loom.
    const sys = systemById(G.world, 'veyl');
    G.world.systemIndex = G.world.systems.indexOf(sys);
    const loom = planetById(G.world, 'loom');
    loom.surveyed = true;
    G.surveyedCount = 6;
    G.surveyedSystems = ['solara', 'veyl'];
    G.visitedSystems = ['solara', 'veyl', 'kethra'];
    G.missionsDone = ['survey-solara', 'survey-veyl', 'mine-cinder', 'carry-haven-husk', 'rescue-tide', 'contact-myrr'];
    G.minedByPlanet = { cinder: 18, spore: 12 };
    G.rescued = ['tide'];
    G.contacts = ['myrr'];
    G.carrying = 'anvil>lantern';
    G.upgrades = { engine: 2, tank: 1, scanner: 1, cargo: 1, shield: 1 };
    G.fuelMax = 150;
    G.cargoMax = 80;
    G.hullMax = 140;
    seedResources(G, { credits: 1240, ore: 37, data: 86, artifacts: 2, fuel: 118, hull: 132 });
    G.ship.x = loom.x + 260;
    G.ship.y = loom.y - 180;
    G.ship.vx = -40;
    G.ship.vy = 25;
    G.ship.angle = -2.4;
    G.camera.x = G.ship.x;
    G.camera.y = G.ship.y;
    G.thrusting = true;
    G.particles.push(...makeParticles(G.ship.x - 30, G.ship.y, '#ffb347', 10, 120));
    seedLog(G, [
      'Surveyed Loom: a ringed giant. Its shepherd moons keep secrets. (+12 data)',
      'Cargo loaded on Anvil: deliver it to Lantern.',
      'FIRST CONTACT — Myrr Spore-Mind. It offers a spore-compass that hums near relics.',
      'Mined 6 ore on Spore (hold 37/80).',
      'MISSION COMPLETE — Survey Veyl (+70 cr, +10 data)',
      'Pirate vessel on scope: Salt Widow.',
      'Asteroid cracked open — salvaged 2 ore.',
    ]);
    G.screen = 'play';
    return;
  }

  if (shot === 'map') {
    G.visitedSystems = ['solara', 'veyl', 'kethra', 'ostran', 'maw'];
    G.surveyedSystems = ['solara', 'veyl', 'kethra'];
    G.missionsDone = ['survey-solara', 'survey-veyl', 'survey-kethra', 'mine-cinder', 'mine-anvil', 'carry-haven-husk', 'carry-anvil-lantern', 'rescue-tide', 'chart-all'];
    G.minedByPlanet = { cinder: 18, anvil: 24 };
    G.upgrades = { engine: 2, tank: 2, scanner: 2, cargo: 1, shield: 1 };
    G.fuelMax = 200;
    G.cargoMax = 80;
    G.hullMax = 140;
    seedResources(G, { credits: 2180, ore: 64, data: 142, artifacts: 3, fuel: 164, hull: 140 });
    seedLog(G, [
      'Warped to Ostran. Cold blue star. Old signals drift here.',
      'Surveyed Lantern: a lighthouse world. Its beacon never dims. (+12 data)',
      'MISSION COMPLETE — Chart the Reach (+250 cr, +20 data)',
      'Traded at Lantern station: sold 40 ore for 360 credits.',
      'Installed Wide Array (+40% scan range).',
    ]);
    const sys = systemById(G.world, 'ostran');
    G.world.systemIndex = G.world.systems.indexOf(sys);
    G.ship.x = 0;
    G.ship.y = -900;
    G.camera.x = 0;
    G.camera.y = -900;
    G.screen = 'map';
    return;
  }

  if (shot === 'land') {
    // Landed on Anvil in Kethra, survey just banked.
    const sys = systemById(G.world, 'kethra');
    G.world.systemIndex = G.world.systems.indexOf(sys);
    const anvil = planetById(G.world, 'anvil');
    anvil.surveyed = true;
    anvil.mined = 24;
    G.surveyedCount = 9;
    G.surveyedSystems = ['solara', 'veyl', 'kethra'];
    G.visitedSystems = ['solara', 'veyl', 'kethra'];
    G.missionsDone = ['survey-solara', 'survey-veyl', 'survey-kethra', 'mine-cinder', 'mine-spore', 'mine-anvil', 'carry-haven-husk'];
    G.minedByPlanet = { cinder: 18, spore: 18, anvil: 24 };
    G.upgrades = { engine: 2, tank: 1, scanner: 2, cargo: 2, shield: 0 };
    G.fuelMax = 150;
    G.cargoMax = 120;
    G.hullMax = 100;
    seedResources(G, { credits: 860, ore: 24, data: 118, artifacts: 1, fuel: 96, hull: 88 });
    G.ship.x = anvil.x;
    G.ship.y = anvil.y - anvil.radius - 40;
    G.camera.x = anvil.x;
    G.camera.y = anvil.y;
    G.landedPlanet = anvil;
    G.landedTab = 'actions';
    G.landedMessage = 'Survey complete — +12 data banked.';
    seedLog(G, [
      'Surveyed Anvil: foundry world. Ore is currency here. (+12 data)',
      'Mined 6 ore on Anvil (hold 24/120).',
      'MISSION COMPLETE — Anvil Run (+120 cr)',
      'Sold 30 ore for 270 credits.',
      'Docked at Anvil station. Upgrades in stock.',
    ]);
    G.screen = 'landed';
    return;
  }

  // Unknown ?shot value: fall back to the title screen.
  G.screen = 'title';
}
