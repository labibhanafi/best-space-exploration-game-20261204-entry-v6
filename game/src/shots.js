// shots.js — deterministic staging for the maker's screenshots. Each scene
// poses the real game state (never a mock-up) on the chart-first deck:
// the great chart, the live inset, and the column in whatever state the
// scene calls for. ?shot=launch|survey|bell|dock picks the scene; the
// game then freezes on that frame for the camera.

import { DECISIONS } from './config.js';
import { refreshDerived } from './main.js';

function setLog(S, entries) {
  S.log = entries.map(([t, who, text]) => ({ t, who, text }));
}

function chartSites(S, world, ids) {
  for (const id of ids) {
    const site = world.sites[id];
    if (site && !site.charted) {
      site.charted = true;
      site.revealed = true;
      S.charted++;
    }
  }
}

function revealNear(S, world, x, y, radius) {
  for (const s of world.sites) {
    if (Math.hypot(s.x - x, s.y - y) < radius) s.revealed = true;
  }
}

function trailBehind(S, count) {
  S.trail = [];
  for (let i = 1; i <= count; i++) {
    S.trail.push({
      x: S.ship.x - Math.cos(S.ship.angle) * (30 + i * 10),
      y: S.ship.y - Math.sin(S.ship.angle) * (30 + i * 10),
      age: 1 - i * 0.07,
    });
  }
}

function pose(S, x, y, angle, thrusting) {
  S.ship.x = x;
  S.ship.y = y;
  S.ship.vx = 0;
  S.ship.vy = 0;
  S.ship.angle = angle;
  S.ship.thrusting = thrusting;
  S.cam.x = x;
  S.cam.y = y;
}

// 1 — THE COVER. Chapter II, nine systems charted, the Wrenlight running
// for Ashkel while the glass storm wall bears down — and the deck's
// decision standing open, both doors priced.
function stageLaunch(S, world) {
  const hero = world.sites[0];
  const ashkel = world.sites[10];
  S.time = 415;
  chartSites(S, world, [0, 1, 2, 3, 5, 6, 8, 9, 11]);
  S.relics = 2;
  revealNear(S, world, hero.x, hero.y, 2700);
  for (const id of [13, 15, 17]) world.sites[id].revealed = true;
  ashkel.revealed = true;
  const angle = Math.atan2(ashkel.y - (ashkel.y + 110), ashkel.x - (ashkel.x - 120));
  pose(S, ashkel.x - 120, ashkel.y + 110, angle, true);
  trailBehind(S, 12);
  S.scanT = 0.18;
  S.scanRadius = 430;
  // the wall, mid-chart and closing: its edge 982 units from the ship
  S.storm.x = S.ship.x + 982 + 400;
  refreshDerived(S, world);
  S.fuel = 57; S.hull = 88; S.power = 66;
  S.credits = 402; S.data = 47; S.specimens = 12; S.score = 8650;
  S.cargo = [
    { name: 'Glasspearl', units: 5, price: 24 },
    { name: 'Hulk Plating', units: 3, price: 28 },
  ];
  S.decision = {
    kind: 'storm',
    site: null,
    title: 'GLASS STORM WALL — 02:44 TO THE WRENLIGHT',
    voice: DECISIONS.storm.voice,
    a: DECISIONS.storm.a,
    b: DECISIONS.storm.b,
  };
  S.target = ashkel;
  S.banner = null;
  setLog(S, [
    ['04:12', 'BELLFAST', 'Contract settled: recover 2 bell relics. 220 cr wired.'],
    ['05:47', 'ALBRECHT', 'Nine systems charted. Ashkel is the next sounding, past the Line.'],
    ['06:31', 'IHARA', 'The wall is glass all the way up. It sounds like a struck pane.'],
    ['06:52', 'VIDAL', 'Ashkel charted or not, we do not outrun glass. The deck decides.'],
  ]);
}

// 2 — mid-survey at Cindra, the survey ring three-fifths full in the inset,
// the chart keeping the voyage's whole shape behind it.
function stageSurvey(S, world) {
  const site = world.sites[1];
  S.time = 1120;
  chartSites(S, world, [0, 2, 3, 4, 5, 6, 8]);
  revealNear(S, world, site.x, site.y, 2400);
  site.revealed = true;
  const angle = Math.atan2(site.y - (site.y + 24), site.x - (site.x - site.radius - 52));
  pose(S, site.x - site.radius - 52, site.y + 24, angle, false);
  S.storm.x = 5200;
  refreshDerived(S, world);
  S.survey = { site, progress: 0.62 };
  S.fuel = 64; S.hull = 91; S.power = 58;
  S.credits = 268; S.data = 29; S.specimens = 9; S.relics = 1; S.score = 4120;
  S.cargo = [
    { name: 'Glasspearl', units: 6, price: 24 },
    { name: 'Rust Ingots', units: 4, price: 13 },
    { name: 'Choir Ice', units: 2, price: 17 },
  ];
  S.target = site;
  setLog(S, [
    ['15:44', 'IHARA', 'The tide here moves like a held breath. Threnos charted.'],
    ['16:30', 'ALBRECHT', 'Seven down. The glass worlds cluster past the Pale Line.'],
    ['17:52', 'OKAFOR', 'Survey rig is drinking the glare. Hull holding at ninety-one.'],
    ['18:26', 'VIDAL', 'Hold station over Cindra and finish the sounding.'],
  ]);
}

// 3 — the bell resolved: thirteen systems charted, the route drawn in mint
// all the way to the Tolling Dark, the Wrenlight running to answer.
function stageBell(S, world) {
  const bell = world.sites.find((s) => s.cls === 'bell');
  S.time = 2860;
  chartSites(S, world, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  S.relics = 3;
  revealNear(S, world, bell.x, bell.y, 1500);
  const angle = Math.atan2(bell.y - (bell.y + 64), bell.x - (bell.x - 320));
  pose(S, bell.x - 320, bell.y + 64, angle, true);
  trailBehind(S, 12);
  S.storm.x = 900;
  refreshDerived(S, world);
  S.fuel = 57; S.hull = 88; S.power = 66;
  S.credits = 402; S.data = 47; S.specimens = 12; S.score = 8650;
  S.cargo = [
    { name: 'Hulk Plating', units: 3, price: 28 },
    { name: 'Glasspearl', units: 5, price: 24 },
  ];
  S.target = bell;
  S.banner = { title: 'THE BELL RESOLVES', sub: 'Its source stands on the chart at last', until: S.time + 1.8, dur: 3.4 };
  setLog(S, [
    ['41:07', 'BELLFAST', 'Contract settled: chart 3 Cinderglass. 140 cr wired.'],
    ['44:19', 'IHARA', 'Third relic aboard. They all hum at ninety-seven seconds.'],
    ['46:52', 'ALBRECHT', 'Thirteen systems charted. Captain — the tolling has a source.'],
    ['47:40', 'VIDAL', 'All hands: we run for the Tolling Dark. Answer it properly.'],
  ]);
}

// 4 — docked at Bellfast: the station's prices laid over the chart,
// the hold ready to sell, the contracts board open.
function stageDock(S, world) {
  const st = world.station;
  S.time = 1690;
  chartSites(S, world, [0, 1, 2, 4, 5, 8]);
  revealNear(S, world, st.x, st.y, 2400);
  pose(S, st.x - st.radius - 30, st.y + 10, 0, false);
  S.storm.x = 3400;
  refreshDerived(S, world);
  S.fuel = 43; S.hull = 77; S.power = 90;
  S.credits = 268; S.data = 31; S.specimens = 7; S.relics = 1; S.score = 4760;
  S.cargo = [{ name: 'Glasspearl', units: 4, price: 24 }];
  S.docked = true;
  setLog(S, [
    ['25:12', 'OKAFOR', 'Ring clamps on. She took two rock strikes getting here.'],
    ['26:03', 'BELLFAST', 'Wrenlight, Bellfast: you are on the ring. Mind the paint.'],
    ['26:40', 'VIDAL', 'Sell the hold, patch the hull, then back to the soundings.'],
  ]);
}

const SCENES = { launch: stageLaunch, survey: stageSurvey, bell: stageBell, dock: stageDock };

export function stageShot(S, world, name) {
  const scene = SCENES[name] ?? stageLaunch;
  scene(S, world);
  // the sol is derived from the clock in live play; a frozen scene sets it
  S.sol = 1 + Math.floor(S.time / 180);
}
