// main.js — the game itself: state, flight, scanning, surveying, docking,
// contracts, chapters, the autopilot that plays when the helm is empty, and
// the Ninth Bell waiting at the rim. Rendering lives in render.js; the
// world in world.js; this file is the rules.

import {
  CHAPTERS, CLASSES, CONTRACTS, DECISIONS, EVENTS, SHIP, SIGNAL_NAME, STORM, WIN_CHARTED, WIN_RELICS,
  WORLD_H, WORLD_W,
} from './config.js';
import { Input } from './input.js';
import { mulberry32, rangeInt } from './random.js';
import { drawGame } from './render.js';
import { sfx, toggleMute, unlockAudio } from './sound.js';
import { stageShot } from './shots.js';
import { currentObjective, generateWorld } from './world.js';

const CARGO_BY_CLASS = {
  tide: 'Tide Kelp', glass: 'Glasspearl', choir: 'Choir Ice',
  rust: 'Rust Ingots', reef: 'Reef Coral', hulk: 'Hulk Plating',
};
const GOODS_PRICE = { 'Tide Kelp': 11, Glasspearl: 24, 'Choir Ice': 17, 'Rust Ingots': 13, 'Reef Coral': 21, 'Hulk Plating': 28 };

const SURVEY_LINES = {
  tide: ['Ihara', 'The tide here moves like a held breath. Charted.'],
  glass: ['Albrecht', 'Glass all the way down. Mind the glare, chart it.'],
  choir: ['Ihara', 'It rang a fifth when we touched it. Beautiful. Charted.'],
  rust: ['Okafor', 'Iron dunes, thin sky, good salvage. Charted.'],
  reef: ['Ihara', 'The reef is alive and it noticed us. Charted, gently.'],
  hulk: ['Okafor', 'She kept her last heading to the end. Salvage logged.'],
  bell: ['Ihara', 'It was never a signal. It was a question.'],
};

// ---- state ------------------------------------------------------------------
export function newState(world, seed) {
  const S = {
    phase: 'play',
    lostReason: '',
    time: 0,
    sol: 1,
    ship: { x: world.station.x - 320, y: world.station.y + 130, vx: 0, vy: 0, angle: -0.5, thrusting: false },
    fuel: 100, hull: 100, power: 100,
    credits: 145, data: 0, specimens: 0, relics: 0, score: 0,
    charted: 0,
    cargo: [],
    cargoCap: SHIP.cargoBase,
    upgrades: { engine: 1, scanner: 1, plating: 1, bay: 1 },
    contracts: Object.fromEntries(CONTRACTS.map((c) => [c.id, { progress: 0, done: false, paid: false }])),
    chapter: 0,
    log: [],
    event: EVENTS[0],
    eventIdx: 0,
    banner: null,
    caption: null,
    scanT: 1,
    scanRadius: SHIP.scanBase,
    survey: null,
    docked: false,
    chartOpen: false,
    waypoint: null,
    target: null,
    objectiveSite: null,
    auto: false,
    idleFor: 0,
    aiSurvey: false,
    aiDockUntil: 0,
    bellReady: false,
    strandedT: 0,
    bumpAt: -9,
    tollCount: 0,
    storm: { x: STORM.startX },
    decision: null,
    lastDecisionAt: -999,
    surveyLatch: null,
    sampledAt: {},
    inStorm: false,
    ui: {},
    cam: { x: world.station.x - 320, y: world.station.y + 130, zoom: 1.12 },
    trail: [],
    trailAt: 0,
    frozen: false,
    rng: mulberry32((seed ^ 0x9e3779b9) >>> 0),
  };
  // the home waters are already sounded: Bellfast and its neighbours are known
  for (const s of world.sites) {
    if (Math.hypot(s.x - S.ship.x, s.y - S.ship.y) < 1080) s.revealed = true;
  }
  logLine(S, 'VIDAL', 'Underway from Bellfast Anchorage. The expanse is unsounded and the bell is tolling.');
  logLine(S, 'ALBRECHT', 'First soundings on the chart. Give me contacts and I will give you a route.');
  say(S, 'Ihara', 'Listen — there it is again. Ninety-seven seconds, right on time.');
  return S;
}

export function logLine(S, who, text) {
  const mm = String(Math.floor(S.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(S.time % 60)).padStart(2, '0');
  S.log.push({ t: `${mm}:${ss}`, who, text });
  if (S.log.length > 42) S.log.shift();
}

export function say(S, who, text) {
  S.caption = { who, text, until: S.time + 6 };
}

function showBanner(S, title, sub) {
  S.banner = { title, sub, until: S.time + 3.4, dur: 3.4 };
}

export function cargoUsed(S) {
  return S.cargo.reduce((sum, item) => sum + item.units, 0);
}

function addCargo(S, name, units) {
  const room = S.cargoCap - cargoUsed(S);
  const kept = Math.max(0, Math.min(units, room));
  if (kept > 0) {
    const line = S.cargo.find((i) => i.name === name);
    if (line) line.units += kept;
    else S.cargo.push({ name, units: kept, price: GOODS_PRICE[name] ?? 10 });
  }
  return kept;
}

// ---- derived state: chapter, contracts, the bell ------------------------------
export function refreshDerived(S, world) {
  const chapter = S.charted >= CHAPTERS[1].until ? 2 : S.charted >= CHAPTERS[0].until ? 1 : 0;
  if (chapter !== S.chapter) {
    S.chapter = chapter;
    logLine(S, 'VIDAL', `${CHAPTERS[chapter].name}. ${CHAPTERS[chapter].objective}.`);
    say(S, 'Albrecht', 'New chapter, Captain. The chart is growing teeth.');
  }
  for (const c of CONTRACTS) {
    const st = S.contracts[c.id];
    if (c.kind === 'glass') st.progress = world.sites.filter((s) => s.cls === 'glass' && s.charted).length;
    else if (c.kind === 'relic') st.progress = S.relics;
    else if (c.kind === 'rim') st.progress = world.sites.filter((s) => s.rim && s.charted).length;
    if (!st.paid && st.progress >= c.need) {
      st.done = true;
      st.paid = true;
      S.credits += c.reward;
      S.score += c.reward;
      showBanner(S, 'CONTRACT COMPLETE', `${c.text} — Bellfast pays ${c.reward} cr`);
      logLine(S, 'BELLFAST', `Contract settled: ${c.text}. ${c.reward} cr wired to the Wrenlight.`);
      sfx.coin();
    }
  }
  const ready = S.charted >= WIN_CHARTED && S.relics >= WIN_RELICS;
  if (ready && !S.bellReady) {
    S.bellReady = true;
    const bell = world.sites.find((s) => s.cls === 'bell');
    if (bell) bell.revealed = true;
    showBanner(S, 'THE BELL RESOLVES', 'Its source stands on the chart at last — go and answer it');
    logLine(S, 'IHARA', 'The tolling has a source now. It resolved the moment we were ready to hear it.');
    sfx.bell();
  }
  S.objectiveSite = currentObjective(world, S.ship, S.bellReady);
}

// ---- actions --------------------------------------------------------------------
export function scanRadiusOf(S) {
  return SHIP.scanBase + 80 * (S.upgrades.scanner - 1);
}

export function doScan(S, world) {
  if (S.power < 3 || S.scanT < 0.55) return false;
  S.power -= 3;
  S.scanT = 0;
  S.scanRadius = scanRadiusOf(S);
  let found = 0;
  for (const s of world.sites) {
    if (!s.revealed && Math.hypot(s.x - S.ship.x, s.y - S.ship.y) <= S.scanRadius + s.radius) {
      s.revealed = true;
      found++;
    }
  }
  sfx.scan();
  if (found > 0) logLine(S, 'ALBRECHT', `Scan sweep: ${found} new contact${found > 1 ? 's' : ''} on the board.`);
  return true;
}

// ---- the storm, its decisions, and the verbs --------------------------------------
// The wall advances whether anyone watches or not. When its leading edge
// comes within reach of the ship, the deck must choose — ride it or burn.
export function stormEdge(S) {
  return S.storm.x - STORM.width / 2;
}

export function stormEtaText(S, targetX) {
  const d = Math.max(0, stormEdge(S) - targetX);
  const secs = Math.round(d / STORM.speed);
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function raiseDecision(S, kind, site) {
  const def = DECISIONS[kind];
  S.decision = {
    kind,
    site: site ?? null,
    title: kind === 'storm'
      ? `${def.title} — ${stormEtaText(S, S.ship.x)} TO THE WRENLIGHT`
      : def.title,
    voice: def.voice,
    a: def.a,
    b: def.b,
  };
  logLine(S, 'ALBRECHT', kind === 'storm'
    ? 'The glass storm wall is bearing down. The deck must choose, Captain.'
    : `${site.name} hangs there with her holds unopened. Strip her, or search her properly?`);
  say(S, 'Albrecht', 'Your call, Captain. Both doors have a price on them.');
}

export function resolveDecision(S, world, choice) {
  const d = S.decision;
  if (!d) return;
  if (d.kind === 'storm') {
    if (choice === 'a') {
      S.hull = Math.max(1, S.hull - 6);
      S.score += 120;
      logLine(S, 'OKAFOR', 'We rode the wall. Hull sang, paint gone, nerve intact. +120 for the story.');
    } else {
      S.fuel = Math.max(0, S.fuel - 14);
      S.ship.vx -= 260;
      S.power = Math.max(0, S.power - 4);
      logLine(S, 'VIDAL', 'Burn clear of the wall. Fourteen fuel for a quiet sky — cheap at the price.');
    }
  } else if (d.kind === 'hulk' && d.site) {
    if (choice === 'a') {
      const gain = rangeInt(S.rng, 18, 30);
      S.credits += gain;
      d.site.stripped = true;
      S.power = Math.max(0, S.power - 3);
      logLine(S, 'OKAFOR', `Stripped ${d.site.name} for ${gain} cr of plate and wire. She is lighter now.`);
    } else {
      S.power = Math.max(0, S.power - 6);
      d.site.relicBonus = 0.25;
      S.score += 40;
      logLine(S, 'IHARA', `We search ${d.site.name} properly — log, chapel, and the captain's drawer.`);
    }
  }
  S.decision = null;
  S.lastDecisionAt = S.time;
  sfx.coin();
}

// SAMPLE: a low, close pass over a world — specimens for fuel, once a while.
export function doSample(S, world, site) {
  if (!site || site.cls === 'hulk' || site.cls === 'bell') return false;
  if (S.time - (S.sampledAt[site.id] ?? -999) < 180) return false;
  if (S.fuel < 4) return false;
  S.fuel -= 4;
  S.sampledAt[site.id] = S.time;
  S.specimens += 2;
  const good = CARGO_BY_CLASS[site.cls];
  if (good) addCargo(S, good, 2);
  S.score += 30;
  logLine(S, 'IHARA', `Low pass over ${site.name}: two specimens netted, four fuel spent. Worth it.`);
  sfx.scan();
  return true;
}

// SALVAGE: strip a hulk from the verb panel, same as the decision's hard door.
export function doSalvage(S, world, site) {
  if (!site || site.cls !== 'hulk' || site.stripped) return false;
  const gain = rangeInt(S.rng, 18, 30);
  site.stripped = true;
  S.credits += gain;
  S.power = Math.max(0, S.power - 3);
  logLine(S, 'OKAFOR', `Stripped ${site.name} for ${gain} cr of plate and wire.`);
  sfx.coin();
  return true;
}

function completeSurvey(S, world, site) {
  const spec = CLASSES[site.cls];
  S.surveyLatch = null;
  site.charted = true;
  S.charted++;
  const data = rangeInt(S.rng, spec.data[0], spec.data[1]);
  const specimens = rangeInt(S.rng, spec.specimens[0], spec.specimens[1]);
  const salvage = rangeInt(S.rng, spec.salvage[0], spec.salvage[1]);
  S.data += data;
  S.specimens += specimens;
  S.credits += salvage;
  let gained = `+${data} data · +${salvage} cr salvage`;
  const good = CARGO_BY_CLASS[site.cls];
  if (good && specimens > 0) {
    const kept = addCargo(S, good, specimens);
    if (kept > 0) gained += ` · ${kept}u ${good} stowed`;
    if (kept < specimens) logLine(S, 'OKAFOR', 'Hold is full, Captain. The rest goes back to the dark.');
  }
  if (S.rng() < spec.relic + (site.relicBonus ?? 0)) {
    site.relic = true;
    S.relics++;
    gained += ' · A BELL RELIC, recovered';
    say(S, 'Ihara', 'This was part of the bell once. It hums at ninety-seven seconds too.');
  }
  S.score += 110 * site.tier + data * 12 + salvage;
  const [who, line] = SURVEY_LINES[site.cls] ?? ['IHARA', 'Charted.'];
  logLine(S, who.toUpperCase(), line);
  sfx.chart();
  if (site.cls === 'bell') {
    S.phase = 'won';
    S.score += 1500 + Math.round(S.fuel) * 2 + Math.round(S.hull) * 2;
    logLine(S, 'IHARA', 'It was never a signal. It was a question — and we answered.');
    sfx.win();
    return;
  }
  showBanner(S, `${site.name.toUpperCase()} CHARTED`, gained);
  refreshDerived(S, world);
}

// ---- docking ----------------------------------------------------------------------
export function nearStation(S, world) {
  return Math.hypot(world.station.x - S.ship.x, world.station.y - S.ship.y) < world.station.radius + 78;
}

function dockAction(S, world, n) {
  const up = S.upgrades;
  if (n === 1) {
    const cost = Math.ceil((100 - S.fuel) * 1.2);
    if (cost > 0 && S.credits >= cost) { S.credits -= cost; S.fuel = 100; logLine(S, 'BELLFAST', `Tanks topped off for ${cost} cr.`); sfx.coin(); }
  } else if (n === 2) {
    const cost = Math.ceil((100 - S.hull) * 1.5);
    if (cost > 0 && S.credits >= cost) { S.credits -= cost; S.hull = 100; logLine(S, 'BELLFAST', `Hull made sound for ${cost} cr.`); sfx.coin(); }
  } else if (n === 3) {
    if (S.cargo.length) {
      const value = S.cargo.reduce((sum, i) => sum + i.units * i.price, 0);
      S.credits += value;
      S.score += Math.round(value / 2);
      S.cargo = [];
      logLine(S, 'BELLFAST', `Hold sold at the board for ${value} cr.`);
      sfx.coin();
    }
  } else if (n >= 4 && n <= 7) {
    const key = ['engine', 'scanner', 'plating', 'bay'][n - 4];
    const price = { engine: 60, scanner: 55, plating: 70, bay: 45 }[key] * up[key];
    if (up[key] < 3 && S.credits >= price) {
      S.credits -= price;
      up[key]++;
      if (key === 'bay') S.cargoCap = SHIP.cargoBase + 12 * (up.bay - 1);
      logLine(S, 'OKAFOR', `${key[0].toUpperCase() + key.slice(1)} refit done — level ${up[key]}. She purrs.`);
      sfx.coin();
    }
  }
}

// ---- flight -----------------------------------------------------------------------
function speedOf(S) {
  return Math.hypot(S.ship.vx, S.ship.vy);
}

function flyShip(S, world, dt, ctrl) {
  const ship = S.ship;
  const engineLv = S.upgrades.engine;
  if (ctrl.turn !== 0) ship.angle += ctrl.turn * SHIP.turnRate * dt;
  ship.thrusting = false;
  if (ctrl.thrust && S.fuel > 0) {
    const thrust = SHIP.thrust * (1 + 0.22 * (engineLv - 1));
    ship.vx += Math.cos(ship.angle) * thrust * dt;
    ship.vy += Math.sin(ship.angle) * thrust * dt;
    S.fuel = Math.max(0, S.fuel - 1.5 * (1 - 0.1 * (engineLv - 1)) * dt);
    ship.thrusting = true;
    S.trailAt -= dt;
    if (S.trailAt <= 0) {
      S.trailAt = 0.03;
      S.trail.push({ x: ship.x - Math.cos(ship.angle) * 34, y: ship.y - Math.sin(ship.angle) * 34, age: 1 });
      if (S.trail.length > 42) S.trail.shift();
    }
  }
  if (ctrl.brake) {
    const keep = Math.max(0, 1 - 2.4 * dt);
    ship.vx *= keep;
    ship.vy *= keep;
    S.fuel = Math.max(0, S.fuel - 0.35 * dt);
  }
  const dragK = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= dragK;
  ship.vy *= dragK;
  // inside the storm wall the wind itself takes a side
  S.inStorm = Math.abs(ship.x - S.storm.x) < STORM.width / 2;
  if (S.inStorm) {
    ship.vx -= 46 * dt;
    S.power = Math.max(0, S.power - 1.4 * dt);
  }
  const sp = speedOf(S);
  const cap = 430;
  if (sp > cap) { ship.vx = (ship.vx / sp) * cap; ship.vy = (ship.vy / sp) * cap; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // the expanse has edges; the Wrenlight turns herself around
  if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 30) { ship.x = WORLD_W - 30; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 30) { ship.y = 30; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 30) { ship.y = WORLD_H - 30; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // rocks bite
  if (S.time - S.bumpAt > 0.4) {
    for (const belt of world.belts) {
      for (const rock of belt.rocks) {
        const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
        if (d < rock.radius + 15 && d > 0.01) {
          const nx = (ship.x - rock.x) / d;
          const ny = (ship.y - rock.y) / d;
          const into = -(ship.vx * nx + ship.vy * ny);
          if (into > 55) {
            const dmg = (into - 45) * 0.055 / (1 + 0.3 * (S.upgrades.plating - 1));
            S.hull -= dmg;
            S.bumpAt = S.time;
            sfx.bump();
            logLine(S, 'OKAFOR', `Rock strike — hull at ${Math.max(0, Math.round(S.hull))}. She felt that one.`);
          }
          ship.vx += nx * (into * 1.4 + 12);
          ship.vy += ny * (into * 1.4 + 12);
          ship.x = rock.x + nx * (rock.radius + 16);
          ship.y = rock.y + ny * (rock.radius + 16);
        }
      }
    }
  }
  // planets are not landing fields: a firm, polite push-off
  for (const site of world.sites) {
    if (site.cls === 'bell') continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    const floor = site.radius + 12;
    if (d < floor && d > 0.01) {
      const nx = (ship.x - site.x) / d;
      const ny = (ship.y - site.y) / d;
      ship.x = site.x + nx * floor;
      ship.y = site.y + ny * floor;
      const into = -(ship.vx * nx + ship.vy * ny);
      if (into > 0) { ship.vx += nx * into * 1.2; ship.vy += ny * into * 1.2; }
    }
  }
  for (const p of S.trail) p.age -= dt * 1.4;
  S.trail = S.trail.filter((p) => p.age > 0);
}

// ---- the autopilot: the ship plays herself when the helm is empty ------------------
function autopilot(S, world, dt) {
  const ship = S.ship;
  const ctrl = { thrust: false, brake: false, turn: 0 };
  S.aiSurvey = false;
  // needs first: fuel, hull, a full hold
  const needPort = S.fuel < 24 || (S.hull < 40 && S.credits > 30) || cargoUsed(S) >= S.cargoCap;
  let goal = null;
  let goalKind = '';
  if (needPort) { goal = world.station; goalKind = 'port'; }
  else if (S.bellReady) { goal = world.sites.find((s) => s.cls === 'bell'); goalKind = 'survey'; }
  else {
    let best = null;
    let bestD = Infinity;
    for (const s of world.sites) {
      if (s.charted || s.cls === 'bell') continue;
      const d = Math.hypot(s.x - ship.x, s.y - ship.y);
      if (s.revealed && d < bestD) { best = s; bestD = d; }
    }
    if (best) { goal = best; goalKind = 'survey'; }
    else {
      for (const s of world.sites) {
        if (s.charted || s.revealed || s.cls === 'bell') continue;
        const d = Math.hypot(s.x - ship.x, s.y - ship.y);
        if (d < bestD) { best = s; bestD = d; }
      }
      if (best) { goal = best; goalKind = 'scan'; }
    }
  }
  if (!goal) return ctrl;
  const dx = goal.x - ship.x;
  const dy = goal.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const goalRadius = goalKind === 'port' ? world.station.radius : goal.radius ?? 60;

  if (goalKind === 'scan' && dist < scanRadiusOf(S) * 0.8) doScan(S, world);
  if (goalKind === 'port' && dist < goalRadius + 70 && speedOf(S) < 70) {
    S.docked = true;
    ship.vx = 0; ship.vy = 0;
    S.aiDockUntil = S.time + 1.1;
    if (S.fuel < 60) dockAction(S, world, 1);
    if (S.hull < 70) dockAction(S, world, 2);
    if (S.cargo.length) dockAction(S, world, 3);
    sfx.dock();
    return ctrl;
  }
  if (goalKind === 'survey' && dist < goalRadius + 78) {
    // settle onto the site and hold the survey
    if (speedOf(S) > 46) ctrl.brake = true;
    else S.aiSurvey = true;
    return ctrl;
  }
  // steer: aim at the goal, corrected by the velocity we already carry
  let aimX = dx;
  let aimY = dy;
  for (const belt of world.belts) { // keep clear of the rocks
    for (const rock of belt.rocks) {
      const rx = ship.x - rock.x;
      const ry = ship.y - rock.y;
      const rd = Math.hypot(rx, ry);
      if (rd < 250 && rd > 0.01) {
        const push = ((250 - rd) / 250) * 320;
        aimX += (rx / rd) * push;
        aimY += (ry / rd) * push;
      }
    }
  }
  const wantSpeed = dist > 620 ? 305 : dist > 260 ? 175 : 62;
  const wvx = (aimX / (Math.hypot(aimX, aimY) || 1)) * wantSpeed;
  const wvy = (aimY / (Math.hypot(aimX, aimY) || 1)) * wantSpeed;
  const svx = wvx - ship.vx;
  const svy = wvy - ship.vy;
  const steerMag = Math.hypot(svx, svy);
  if (steerMag > 14) {
    const want = Math.atan2(svy, svx);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ctrl.turn = Math.max(-1, Math.min(1, diff * 2.4));
    if (Math.abs(diff) < 0.55 && S.fuel > 0) ctrl.thrust = true;
  }
  return ctrl;
}

// ---- the step ------------------------------------------------------------------------
export function stepGame(S, world, input, dt) {
  if (S.phase === 'play') S.time += dt;
  S.sol = 1 + Math.floor(S.time / 180);
  if (S.scanT < 1) S.scanT = Math.min(1, S.scanT + dt / 0.9);
  S.power = Math.min(100, S.power + 2.2 * dt);
  // ambient events rotate through the top bar
  const idx = Math.floor(S.time / 42) % EVENTS.length;
  if (idx !== S.eventIdx) { S.eventIdx = idx; S.event = EVENTS[idx]; }
  // the bell tolls on its own schedule
  const tolls = Math.floor(S.time / 97.3);
  if (tolls !== S.tollCount) {
    S.tollCount = tolls;
    sfx.bell();
    say(S, 'Ihara', 'There — the bell again. Ninety-seven seconds, to the heartbeat.');
  }
  // the storm wall advances; when it has crossed the whole chart it gathers again
  if (S.phase === 'play' && !S.frozen) {
    S.storm.x -= STORM.speed * dt;
    if (S.storm.x < -STORM.width) {
      S.storm.x = STORM.startX;
      logLine(S, 'ALBRECHT', 'The wall has crossed the expanse. Another is gathering past the rim.');
    }
    // and when it bears down on the ship, the deck must choose
    if (!S.decision && S.time - S.lastDecisionAt > 150
      && stormEdge(S) - S.ship.x > 0 && stormEdge(S) - S.ship.x < 1050) {
      raiseDecision(S, 'storm', null);
    }
  }

  if (S.phase !== 'play') {
    if (input.tapped('KeyR')) return 'restart';
    input.endFrame();
    return null;
  }

  // helm: a human outranks the autopilot the moment they touch anything
  const humanActive = input.down.size > 0 || input.mouse.clicked;
  if (humanActive) { S.idleFor = 0; S.auto = false; } else S.idleFor += dt;
  if (!S.frozen && S.idleFor > 1.2 && !S.docked && !S.decision) S.auto = true;

  if (input.tapped('KeyN')) toggleMute();

  // a standing decision outranks the helm: keys 1/2, or a click on a button.
  // The ship holds her position while the deck chooses.
  if (S.decision) {
    if (input.tapped('Digit1')) resolveDecision(S, world, 'a');
    else if (input.tapped('Digit2')) resolveDecision(S, world, 'b');
    else if (input.mouse.clicked) {
      if (hitRect(S.ui.decisionA, input.mouse)) resolveDecision(S, world, 'a');
      else if (hitRect(S.ui.decisionB, input.mouse)) resolveDecision(S, world, 'b');
    }
    if (S.decision) { input.endFrame(); return null; }
  }

  // clicks on the great chart lay in a course
  if (input.mouse.clicked && Array.isArray(S.ui.chartNodes)) {
    for (const node of S.ui.chartNodes) {
      if (Math.hypot(node.x - input.mouse.cx, node.y - input.mouse.cy) < node.r + 8) {
        S.waypoint = node.site;
        logLine(S, 'ALBRECHT', `Course laid in for ${node.site.name}.`);
        break;
      }
    }
  }

  if (S.docked) {
    if (S.auto && S.time >= S.aiDockUntil) {
      S.docked = false;
      logLine(S, 'OKAFOR', 'Autopilot: cast off from Bellfast, tanks and hold seen to.');
    } else {
      for (let n = 1; n <= 7; n++) if (input.tapped('Digit' + n)) dockAction(S, world, n);
      if (input.tapped('KeyF')) { S.docked = false; logLine(S, 'VIDAL', 'Cast off. Back to the soundings.'); }
      input.endFrame();
      return null;
    }
  }
  // verbs: J latches a survey onto the site in range; K samples a world or
  // strips a hulk. The panel in the corner column shows what is on offer.
  const verbSite = nearestSurveyable(S, world);
  if (input.tapped('KeyJ')) {
    S.surveyLatch = verbSite && S.surveyLatch !== verbSite ? verbSite : null;
  }
  if (input.tapped('KeyK')) {
    const t = verbSite ?? S.target;
    if (t) { if (t.cls === 'hulk') doSalvage(S, world, t); else doSample(S, world, t); }
  }
  if (input.mouse.clicked) {
    if (hitRect(S.ui.verbJ, input.mouse) && verbSite) {
      S.surveyLatch = S.surveyLatch !== verbSite ? verbSite : null;
    }
    if (hitRect(S.ui.verbK, input.mouse)) {
      const t = verbSite ?? S.target;
      if (t) { if (t.cls === 'hulk') doSalvage(S, world, t); else doSample(S, world, t); }
    }
  }

  if (input.tapped('KeyF') && nearStation(S, world) && speedOf(S) < 80) {
    S.docked = true;
    S.ship.vx = 0;
    S.ship.vy = 0;
    sfx.dock();
    logLine(S, 'BELLFAST', 'Wrenlight, Bellfast: you are on the ring. Mind the paint.');
    input.endFrame();
    return null;
  }

  // scan on the tap, survey on the hold — or on the verb latch
  const latchedSite = nearestSurveyable(S, world);
  let surveyHeld = input.held('KeyE') || S.aiSurvey
    || (S.surveyLatch !== null && latchedSite === S.surveyLatch);
  // a hulk in survey range asks its question once, before any stripping
  if (latchedSite && latchedSite.cls === 'hulk' && !latchedSite.offered && !S.decision) {
    latchedSite.offered = true;
    raiseDecision(S, 'hulk', latchedSite);
    input.endFrame();
    return null;
  }
  if (input.tapped('KeyE')) {
    const near = nearestSurveyable(S, world);
    if (!near) doScan(S, world);
  }

  // control: the human's hands, or the autopilot's
  let ctrl = { thrust: false, brake: false, turn: 0 };
  if (S.auto) ctrl = autopilot(S, world, dt);
  else {
    if (input.held('KeyA', 'ArrowLeft')) ctrl.turn -= 1;
    if (input.held('KeyD', 'ArrowRight')) ctrl.turn += 1;
    if (input.held('KeyW', 'ArrowUp')) ctrl.thrust = true;
    if (input.held('KeyS', 'ArrowDown')) ctrl.brake = true;
  }
  if (!S.frozen) flyShip(S, world, dt, ctrl);

  // surveying: hold position and hold E beside a revealed, uncharted site
  const site = nearestSurveyable(S, world);
  if (surveyHeld && site && speedOf(S) < 95) {
    if (site.cls === 'bell' && !S.bellReady) {
      if (!S.survey || S.survey.site !== site) logLine(S, 'IHARA', 'It hears us, but it is sealed. Chart the expanse; carry its relics home.');
      S.survey = null;
    } else {
      if (!S.survey || S.survey.site !== site) S.survey = { site, progress: 0 };
      const need = (site.cls === 'bell' ? SHIP.bellSurveyTime : SHIP.surveyTime) / (1 + 0.25 * (S.upgrades.scanner - 1));
      S.survey.progress += dt / need;
      if (S.survey.progress >= 1) {
        S.survey = null;
        completeSurvey(S, world, site);
      }
    }
  } else if (S.survey && !S.aiSurvey) {
    S.survey = null;
  }

  // the detail card follows the nearest known site
  S.target = nearestKnown(S, world);
  refreshDerived(S, world);

  // camera follows the ship, gentle as a hand on the rail
  const camK = Math.min(1, dt * 3.6);
  S.cam.x += (S.ship.x - S.cam.x) * camK;
  S.cam.y += (S.ship.y - S.cam.y) * camK;

  // endings
  if (S.hull <= 0) {
    S.hull = 0;
    S.phase = 'lost';
    S.lostReason = 'wrecked';
    sfx.lose();
  } else if (S.fuel <= 0.01 && speedOf(S) < 5 && !nearStation(S, world)) {
    S.strandedT += dt;
    if (S.strandedT > 6) {
      S.phase = 'lost';
      S.lostReason = 'adrift';
      sfx.lose();
    }
  } else S.strandedT = 0;

  input.endFrame();
  return null;
}

function hitRect(rect, mouse) {
  return rect && mouse.cx >= rect.x && mouse.cx <= rect.x + rect.w
    && mouse.cy >= rect.y && mouse.cy <= rect.y + rect.h;
}

function nearestSurveyable(S, world) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.sites) {
    if (!s.revealed || s.charted) continue;
    const d = Math.hypot(s.x - S.ship.x, s.y - S.ship.y) - s.radius;
    if (d < 84 && d < bestD) { best = s; bestD = d; }
  }
  return best;
}

function nearestKnown(S, world) {
  if (S.waypoint && !S.waypoint.charted) return S.waypoint;
  let best = null;
  let bestD = 760;
  for (const s of world.sites) {
    if (!s.revealed) continue;
    const d = Math.hypot(s.x - S.ship.x, s.y - S.ship.y);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best ?? S.objectiveSite;
}

// ---- boot -----------------------------------------------------------------------------
function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') ?? 12) || 12;
  let world = generateWorld(seed);
  let S = newState(world, seed);
  const input = new Input(canvas);
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });

  const shot = params.get('shot');
  if (shot) {
    stageShot(S, world, shot);
    S.frozen = true;
  }

  // a handle for the maker's own play-tests: state, world and a fresh start
  window.TIDEWARD = {
    get S() { return S; },
    get world() { return world; },
    restart() { world = generateWorld(seed); S = newState(world, seed); },
    stage(name) { stageShot(S, world, name); },
    refresh() { refreshDerived(S, world); },
  };

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (!S.frozen) {
      const signal = stepGame(S, world, input, dt);
      if (signal === 'restart') { world = generateWorld(seed); S = newState(world, seed); }
    } else {
      input.endFrame();
    }
    drawGame(ctx, S, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
