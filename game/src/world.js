// world.js — builds the Threnody Expanse from a seed: 21 sites in six
// classes plus the signal source, the Bellfast Anchorage, and the rock
// belts that make a route a decision. Same seed, same expanse, always.

import { CLASSES, HERO_NAME, SITE_COUNT, STATION_NAME, WORLD_H, WORLD_W } from './config.js';
import { mulberry32, range, rangeInt } from './random.js';

const NAME_PARTS = {
  tide: [['Threnos', ''], ['Marea', 'the Patient'], ['Ondine', ''], ['Vess', 'the Drowned'], ['Pelagia', '']],
  glass: [['Cindra', ''], ['Vitris', 'the Clear'], ['Ashkel', ''], ['Sear', 'the Bright']],
  choir: [['Canticle', ''], ['Vesper', 'Minor'], ['Lumen', 'the Pale'], ['Hymn', '']],
  rust: [['Ferric', 'Reach'], ['Ochre', ''], ['Dunmore', ''], ['Karsk', 'the Red']],
  reef: [['Atoll', 'Nine'], ['Shallow', 'Verge'], ['Coralie', ''], ['Brinemere', '']],
  hulk: [['The Long Regret', ''], ['Sister Anvil', ''], ['Cargo of Hours', '']],
};

// The class of every site, in chart order: a spread of the expanse with the
// hero giant early and the bell waiting at the far rim.
const SITE_CLASSES = [
  'tide', 'glass', 'choir', 'rust', 'reef', 'glass', 'tide', 'hulk',
  'choir', 'rust', 'glass', 'reef', 'tide', 'choir', 'hulk', 'rust',
  'glass', 'reef', 'tide', 'choir', 'bell',
];

export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const sites = [];
  const margin = 420;
  let nameCursor = { tide: 0, glass: 0, choir: 0, rust: 0, reef: 0, hulk: 0, bell: 0 };

  for (let i = 0; i < SITE_COUNT; i++) {
    const cls = SITE_CLASSES[i];
    const spec = CLASSES[cls];
    // Rejection-sample a spot that keeps its distance from the others.
    let x = 0;
    let y = 0;
    let ok = false;
    for (let tries = 0; tries < 80 && !ok; tries++) {
      x = range(rng, margin, WORLD_W - margin);
      y = range(rng, margin, WORLD_H - margin);
      ok = sites.every((s) => Math.hypot(s.x - x, s.y - y) > 560);
    }
    const radius = cls === 'tide' ? rangeInt(rng, 120, 170)
      : cls === 'bell' ? 92
      : cls === 'hulk' ? rangeInt(rng, 54, 74)
      : rangeInt(rng, 62, 104);
    const parts = NAME_PARTS[cls] ?? [[SIGNAL_NAME_PART, '']];
    const picked = cls === 'bell'
      ? ['The Tolling Dark', '']
      : parts[nameCursor[cls] % parts.length];
    nameCursor[cls] += 1;
    sites.push({
      id: i,
      cls,
      name: picked[0] + (picked[1] ? ' ' + picked[1] : ''),
      x: Math.round(x),
      y: Math.round(y),
      radius,
      tier: rangeInt(rng, 1, 3),
      hazard: spec.hazard,
      seed: rangeInt(rng, 1, 1 << 30),
      revealed: false,
      charted: false,
      relic: false, // rolled when the survey completes
    });
  }

  // The hero: Threnos, the great ringed tide giant, always the same presence.
  const hero = sites[0];
  hero.name = HERO_NAME;
  hero.radius = 248;
  hero.tier = 3;

  // The Pale Line: the rim half of the chart, for the chapter and contracts.
  for (const s of sites) s.rim = s.x > WORLD_W * 0.52;

  const station = {
    name: STATION_NAME,
    x: Math.round(WORLD_W * 0.30),
    y: Math.round(WORLD_H * 0.58),
    radius: 118,
  };

  // Three rock belts: loose fields of tumbling stone between the lanes.
  const belts = [];
  for (let b = 0; b < 3; b++) {
    const cx = range(rng, 900, WORLD_W - 900);
    const cy = range(rng, 700, WORLD_H - 700);
    const rocks = [];
    const n = rangeInt(rng, 16, 22);
    for (let r = 0; r < n; r++) {
      rocks.push({
        x: Math.round(cx + range(rng, -460, 460)),
        y: Math.round(cy + range(rng, -300, 300)),
        radius: rangeInt(rng, 12, 30),
        seed: rangeInt(rng, 1, 1 << 30),
        spin: range(rng, -0.4, 0.4),
      });
    }
    belts.push({ cx, cy, rocks });
  }

  return { seed, sites, station, belts };
}

const SIGNAL_NAME_PART = 'The Tolling Dark';

// The site the chapter is currently pointing at: nearest uncharted revealed
// site, else the bell once it resolves, else null (go and scan).
export function currentObjective(world, ship, bellReady) {
  if (bellReady) return world.sites.find((s) => s.cls === 'bell') ?? null;
  let best = null;
  let bestD = Infinity;
  for (const s of world.sites) {
    if (s.charted || s.cls === 'bell') continue;
    const d = Math.hypot(s.x - ship.x, s.y - ship.y);
    if (s.revealed && d < bestD) { best = s; bestD = d; }
  }
  return best;
}
