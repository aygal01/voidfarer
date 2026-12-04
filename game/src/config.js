// VOIDFARER configuration and content data.
// Five star systems of the Shattered Reach, 22 worlds, 24 missions, ship
// upgrades, three alien factions and every named place in the game.
// All names, art and fiction here are original to this game.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const PANEL_X = 900;
export const PANEL_W = 380;
export const WORLD_R = 2600;
export const GAME_SEED = 20261204;
export const SAVE_KEY = 'voidfarer-save-v1';

// Ship tuning.
export const SHIP = {
  thrust: 260,
  turnRate: 3.4,
  maxSpeed: 420,
  fuelMax: 100,
  fuelBurn: 2.6,
  hullMax: 100,
  cargoMax: 40,
  laserCooldown: 0.28,
  scanRange: 520,
};

export const WARP_FUEL = 12;
export const RESCUE_COST = 50;
export const RESCUE_FUEL = 45;

// Star systems. x/y are galaxy-map coordinates (0..1000); planets orbit the
// system star at the world centre (0,0).
export const SYSTEMS = [
  {
    id: 'solara', name: 'SOLARA', sub: 'Home light', color: '#ffd27a',
    starColor: '#ffdf8a', starRadius: 150, mapX: 180, mapY: 620,
    blurb: 'The warm hearth system. Kestrel launches from here.',
    planets: [
      { id: 'haven', name: 'Haven', kind: 'garden', color: '#4fae62', radius: 62, orbit: 520, speed: 0.020, angle: 0.4, ore: 4, station: true, blurb: 'Green homeworld. Markets, fuel, old friends.' },
      { id: 'cinder', name: 'Cinder', kind: 'volcanic', color: '#c65a2e', radius: 44, orbit: 340, speed: 0.034, angle: 2.1, ore: 9, blurb: 'A cracked ember world. Rich veins under the lava.' },
      { id: 'tide', name: 'Tide', kind: 'ocean', color: '#3f8fd2', radius: 54, orbit: 760, speed: 0.014, angle: 4.4, ore: 5, blurb: 'One endless sea. Something sings below the waves.' },
      { id: 'pale', name: 'Pale', kind: 'ice', color: '#cfe6ef', radius: 38, orbit: 1020, speed: 0.010, angle: 5.6, ore: 7, blurb: 'Frozen moon of a dead giant. Ice caves hide relics.' },
    ],
  },
  {
    id: 'veyl', name: 'VEYL', sub: 'The green veil', color: '#7fe0a8',
    starColor: '#9fe8b0', starRadius: 120, mapX: 430, mapY: 300,
    blurb: 'Jungle light filters through spore clouds.',
    planets: [
      { id: 'marrow', name: 'Marrow', kind: 'jungle', color: '#2e8f4e', radius: 58, orbit: 480, speed: 0.022, angle: 1.2, ore: 6, blurb: 'Fungal forests taller than cities.' },
      { id: 'husk', name: 'Husk', kind: 'desert', color: '#d8b06a', radius: 50, orbit: 700, speed: 0.016, angle: 3.3, ore: 8, station: true, blurb: 'Buried arcologies. Traders dig up the past.' },
      { id: 'loom', name: 'Loom', kind: 'ringed', color: '#b98ad4', radius: 66, orbit: 980, speed: 0.011, angle: 5.0, ore: 6, ring: true, blurb: 'A ringed giant. Its shepherd moons keep secrets.' },
      { id: 'spore', name: 'Spore', kind: 'toxic', color: '#8fae3f', radius: 36, orbit: 300, speed: 0.040, angle: 0.1, ore: 10, blurb: 'Acid rain, glowing spores. Bring a filter.' },
    ],
  },
  {
    id: 'kethra', name: 'KETHRA', sub: 'The forge', color: '#ff9a5c',
    starColor: '#ffb37a', starRadius: 170, mapX: 700, mapY: 640,
    blurb: 'A young red star. Metal rains from its sky.',
    planets: [
      { id: 'anvil', name: 'Anvil', kind: 'metallic', color: '#9aa4b0', radius: 56, orbit: 460, speed: 0.024, angle: 2.6, ore: 12, station: true, blurb: 'Foundry world. Ore is currency here.' },
      { id: 'slag', name: 'Slag', kind: 'volcanic', color: '#d2691e', radius: 42, orbit: 300, speed: 0.038, angle: 4.9, ore: 11, blurb: 'Rivers of molten iron. Loud, hot, profitable.' },
      { id: 'grind', name: 'Grind', kind: 'barren', color: '#8a7a68', radius: 46, orbit: 720, speed: 0.015, angle: 0.8, ore: 9, blurb: 'Strip-mined husk. The drills never sleep.' },
      { id: 'ember', name: 'Ember', kind: 'lava', color: '#e04a2a', radius: 40, orbit: 940, speed: 0.012, angle: 3.9, ore: 10, blurb: 'A world mid-birth. Landing pads float on magma.' },
      { id: 'vault', name: 'Vault', kind: 'ice', color: '#a8d8e8', radius: 34, orbit: 1180, speed: 0.009, angle: 1.7, ore: 8, blurb: 'A frozen vault world. Something is locked inside.' },
    ],
  },
  {
    id: 'ostran', name: 'OSTRAN', sub: 'The quiet deep', color: '#8ab8ff',
    starColor: '#a8ccff', starRadius: 110, mapX: 840, mapY: 260,
    blurb: 'Cold blue star. Old signals drift here.',
    planets: [
      { id: 'lantern', name: 'Lantern', kind: 'ocean', color: '#2f6fb2', radius: 52, orbit: 500, speed: 0.021, angle: 5.2, ore: 5, station: true, blurb: 'A lighthouse world. Its beacon never dims.' },
      { id: 'hollow', name: 'Hollow', kind: 'barren', color: '#6a6a72', radius: 48, orbit: 740, speed: 0.015, angle: 2.2, ore: 9, blurb: 'A hollow planet. Echoes answer your scans.' },
      { id: 'choir', name: 'Choir', kind: 'crystal', color: '#7fe0e0', radius: 44, orbit: 960, speed: 0.011, angle: 0.5, ore: 11, blurb: 'Singing crystal plains. The ground harmonises.' },
      { id: 'wraith', name: 'Wraith', kind: 'gas', color: '#5c6a9a', radius: 70, orbit: 1220, speed: 0.008, angle: 4.1, ore: 4, blurb: 'A gas giant with a face in the storm.' },
    ],
  },
  {
    id: 'maw', name: 'THE MAW', sub: 'The edge', color: '#ff6a8a',
    starColor: '#ff8aa0', starRadius: 90, mapX: 560, mapY: 820,
    blurb: 'A dying star at the Reach’s rim. Few return.',
    planets: [
      { id: 'keel', name: 'Keel', kind: 'barren', color: '#7a5a4a', radius: 46, orbit: 420, speed: 0.026, angle: 1.9, ore: 10, station: true, blurb: 'Last port before the dark. Rough, honest, far.' },
      { id: 'shard', name: 'Shard', kind: 'crystal', color: '#d4a0ff', radius: 40, orbit: 660, speed: 0.018, angle: 3.6, ore: 12, blurb: 'A shattered world held together by its own field.' },
      { id: 'gullet', name: 'Gullet', kind: 'gas', color: '#3a2a5a', radius: 78, orbit: 980, speed: 0.010, angle: 5.8, ore: 6, blurb: 'It eats light. Pilots swear it watches back.' },
      { id: 'relic', name: 'Relic', kind: 'ruin', color: '#b8a888', radius: 52, orbit: 1280, speed: 0.008, angle: 0.2, ore: 14, blurb: 'A dead civilisation’s capital. The grand prize.' },
      { id: 'thorn', name: 'Thorn', kind: 'ice', color: '#9fb8d8', radius: 36, orbit: 1500, speed: 0.007, angle: 2.9, ore: 9, blurb: 'Spiked ice plains at the very rim of the map.' },
    ],
  },
];

// Alien factions met at anomaly beacons.
export const FACTIONS = [
  { id: 'velari', name: 'Velari Choir', color: '#7fe0e0', text: 'The Velari sing in radio. They gift you a star-chart and ask only that you remember their song.' },
  { id: 'karn', name: 'Karn Remnant', color: '#d8b06a', text: 'The Karn are machines that outlived their makers. They trade old war-maps for ore, and warn you about the Maw.' },
  { id: 'myrr', name: 'Myrr Spore-Mind', color: '#8fae3f', text: 'The Myrr think as one green mind across a hundred worlds. It offers you a spore-compass that hums near relics.' },
];

// Ship upgrades, bought at station worlds. level is 0-based; each entry is
// the next level to buy.
export const UPGRADES = [
  { id: 'engine', name: 'Ion Engine', levels: [
    { name: 'Mk II Thrusters', cost: 120, desc: '+25% thrust' },
    { name: 'Mk III Thrusters', cost: 260, desc: '+25% thrust' },
    { name: 'Mk IV Torch Drive', cost: 480, desc: '+25% thrust' },
  ]},
  { id: 'tank', name: 'Fuel Tank', levels: [
    { name: 'Aux Tank', cost: 100, desc: '+50 max fuel' },
    { name: 'Twin Tanks', cost: 220, desc: '+50 max fuel' },
    { name: 'Deep Reserve', cost: 420, desc: '+50 max fuel' },
  ]},
  { id: 'scanner', name: 'Deep Scanner', levels: [
    { name: 'Wide Array', cost: 110, desc: '+40% scan range' },
    { name: 'Anomaly Lens', cost: 240, desc: '+40% scan range' },
    { name: 'Relic Sight', cost: 440, desc: '+40% scan range' },
  ]},
  { id: 'cargo', name: 'Cargo Hold', levels: [
    { name: 'Ore Racks', cost: 90, desc: '+40 max ore' },
    { name: 'Bulk Bays', cost: 200, desc: '+40 max ore' },
    { name: 'Hauler Frame', cost: 380, desc: '+40 max ore' },
  ]},
  { id: 'shield', name: 'Ablative Shield', levels: [
    { name: 'Shield Mesh', cost: 130, desc: '+40 max hull' },
    { name: 'Plate Armour', cost: 280, desc: '+40 max hull' },
    { name: 'Aegis Weave', cost: 500, desc: '+40 max hull' },
  ]},
];

export const FUEL_PRICE = 2;   // credits per unit of fuel
export const ORE_PRICE = 9;    // credits per unit of ore sold
export const MINE_YIELD = 6;   // ore per mining action
export const SURVEY_DATA = 12; // data per survey

// Mission catalogue. `type` drives the checker in missions.js.
export const MISSIONS = [
  { id: 'survey-solara', title: 'Survey Solara', type: 'survey', target: 'solara', desc: 'Survey a world in the Solara system.', reward: { credits: 60, data: 10 } },
  { id: 'survey-veyl', title: 'Survey Veyl', type: 'survey', target: 'veyl', desc: 'Survey a world in the Veyl system.', reward: { credits: 70, data: 10 } },
  { id: 'survey-kethra', title: 'Survey Kethra', type: 'survey', target: 'kethra', desc: 'Survey a world in the Kethra system.', reward: { credits: 80, data: 10 } },
  { id: 'survey-ostran', title: 'Survey Ostran', type: 'survey', target: 'ostran', desc: 'Survey a world in the Ostran system.', reward: { credits: 90, data: 10 } },
  { id: 'survey-maw', title: 'Survey the Maw', type: 'survey', target: 'maw', desc: 'Survey a world at the very edge.', reward: { credits: 120, data: 15 } },
  { id: 'mine-cinder', title: 'Ember Claim', type: 'mine', target: 'cinder', amount: 18, desc: 'Mine 18 ore on Cinder.', reward: { credits: 90 } },
  { id: 'mine-spore', title: 'Spore Harvest', type: 'mine', target: 'spore', amount: 18, desc: 'Mine 18 ore on Spore.', reward: { credits: 90 } },
  { id: 'mine-anvil', title: 'Anvil Run', type: 'mine', target: 'anvil', amount: 24, desc: 'Mine 24 ore on Anvil.', reward: { credits: 120 } },
  { id: 'mine-choir', title: 'Choir Crystals', type: 'mine', target: 'choir', amount: 18, desc: 'Mine 18 ore on Choir.', reward: { credits: 100 } },
  { id: 'mine-relic', title: 'Relic Dig', type: 'mine', target: 'relic', amount: 24, desc: 'Mine 24 ore on Relic.', reward: { credits: 150, artifacts: 1 } },
  { id: 'carry-haven-husk', title: 'Seed Run', type: 'carry', from: 'haven', to: 'husk', desc: 'Pick up seed stock on Haven, deliver to Husk.', reward: { credits: 140 } },
  { id: 'carry-anvil-lantern', title: 'Lantern Freight', type: 'carry', from: 'anvil', to: 'lantern', desc: 'Haul forged parts from Anvil to Lantern.', reward: { credits: 160 } },
  { id: 'carry-husk-keel', title: 'Keel Supply', type: 'carry', from: 'husk', to: 'keel', desc: 'Carry supplies from Husk to Keel, the last port.', reward: { credits: 200 } },
  { id: 'carry-lantern-haven', title: 'Homeward Bound', type: 'carry', from: 'lantern', to: 'haven', desc: 'Bring beacon parts from Lantern back to Haven.', reward: { credits: 180 } },
  { id: 'rescue-tide', title: 'Voices Under Tide', type: 'rescue', target: 'tide', desc: 'Rescue the stranded crew near Tide.', reward: { credits: 110, data: 8 } },
  { id: 'rescue-hollow', title: 'Hollow Echo', type: 'rescue', target: 'hollow', desc: 'Rescue the stranded crew near Hollow.', reward: { credits: 130, data: 8 } },
  { id: 'rescue-thorn', title: 'Thorn Rescue', type: 'rescue', target: 'thorn', desc: 'Rescue the stranded crew near Thorn.', reward: { credits: 170, data: 12 } },
  { id: 'contact-velari', title: 'First Contact: Velari', type: 'contact', target: 'velari', desc: 'Answer the singing beacon in Ostran.', reward: { data: 25, artifacts: 1 } },
  { id: 'contact-karn', title: 'First Contact: Karn', type: 'contact', target: 'karn', desc: 'Answer the machine beacon in Kethra.', reward: { data: 25, artifacts: 1 } },
  { id: 'contact-myrr', title: 'First Contact: Myrr', type: 'contact', target: 'myrr', desc: 'Answer the spore beacon in Veyl.', reward: { data: 25, artifacts: 1 } },
  { id: 'chart-all', title: 'Chart the Reach', type: 'chart', desc: 'Warp to all five star systems.', reward: { credits: 250, data: 20 } },
  { id: 'rich', title: 'Fat Purse', type: 'rich', amount: 1000, desc: 'Hold 1,000 credits at once.', reward: { artifacts: 1 } },
  { id: 'ore-baron', title: 'Ore Baron', type: 'orebaron', amount: 100, desc: 'Hold 100 ore at once.', reward: { credits: 200 } },
  { id: 'grand-survey', title: 'The Grand Survey', type: 'grand', amount: 20, desc: 'Complete 20 missions to finish the Grand Survey.', reward: { credits: 500, artifacts: 3 } },
];

// Anomaly beacons: one per faction, placed in a fixed system.
export const ANOMALIES = [
  { id: 'anom-velari', faction: 'velari', system: 'ostran', x: 900, y: -700 },
  { id: 'anom-karn', faction: 'karn', system: 'kethra', x: -1000, y: 800 },
  { id: 'anom-myrr', faction: 'myrr', system: 'veyl', x: 1100, y: 500 },
  { id: 'anom-tide', faction: null, system: 'solara', x: 700, y: 900, rescue: 'tide' },
  { id: 'anom-hollow', faction: null, system: 'ostran', x: -900, y: -900, rescue: 'hollow' },
  { id: 'anom-thorn', faction: null, system: 'maw', x: 1300, y: -1100, rescue: 'thorn' },
];

export const PIRATE_NAMES = ['Red Keel', 'Gullet Jack', 'Salt Widow', 'Hollow King', 'Maw Rat'];

export const TIPS = [
  'Thrust burns fuel. Plan your route, then burn in short bursts.',
  'Land with E when you are slow and close to a planet.',
  'Survey a world once for data. Mine it for ore. Sell ore at stations.',
  'Warp from the star map (M). Each warp costs 12 fuel.',
  'Asteroids hurt. Shoot them with Space, or steer around the belt.',
  'Anomaly beacons hum when you are near. Press E to answer them.',
  'Out of fuel? Press R to call a rescue tug — 50 credits.',
  'Station worlds sell fuel and ship upgrades. Land and trade.',
];
