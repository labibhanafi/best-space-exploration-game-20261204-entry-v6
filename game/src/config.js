// config.js — every constant of TIDEWARD SURVEY in one place: the fiction,
// the layout of the command deck, the world size and the planet-class table.
// Nothing in here moves; the other files read it.

// ---- fiction -------------------------------------------------------------
export const TITLE = 'TIDEWARD SURVEY';
export const SHIP_NAME = 'ISV Wrenlight';
export const CAPTAIN = 'Ines Vidal';
export const EXPANSE = 'the Threnody Expanse';
export const SIGNAL_NAME = 'the Ninth Bell';
export const SIGNAL_PERIOD = '97.3 s';
export const STATION_NAME = 'Bellfast Anchorage';
export const HERO_NAME = 'Threnos';

export const CREW = [
  { name: 'Tome Albrecht', role: 'Navigator', trait: 'Counts everything twice' },
  { name: 'Sef Okafor', role: 'Engineer', trait: 'Swears by the Wrenlight' },
  { name: 'Runa Ihara', role: 'Xenologist', trait: 'Talks back to the bell' },
];

// ---- layout (the left-rail command deck) ---------------------------------
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const TOP_H = 44;          // slim top bar, event banner lives inside it
export const RAIL_W = 296;        // the tall left command rail
export const BAND_H = 84;         // bottom ticker / logue band
export const PORT_X = RAIL_W;     // planet viewport starts after the rail
export const PORT_Y = TOP_H;
export const PORT_W = VIEW_W - RAIL_W;
export const PORT_H = VIEW_H - TOP_H - BAND_H;

// ---- world ---------------------------------------------------------------
export const WORLD_W = 5600;
export const WORLD_H = 3800;
export const SITE_COUNT = 21;
export const WIN_CHARTED = 12;    // sites charted before the bell resolves
export const WIN_RELICS = 2;      // relics carried before the bell resolves

// ---- ship ----------------------------------------------------------------
export const SHIP = {
  thrust: 235,          // units / s^2 at engine level 1
  turnRate: 3.1,        // rad / s
  drag: 0.055,          // gentle drift damping per second
  maxFuel: 100,
  maxHull: 100,
  maxPower: 100,
  cargoBase: 30,
  scanBase: 330,        // scan radius at scanner level 1
  surveyTime: 2.3,      // seconds of held survey at scanner level 1
  bellSurveyTime: 4.2,  // the bell takes longer to answer
};

// ---- planet classes --------------------------------------------------------
// One row per class: how it is drawn (palette), what it pays, how it bites.
export const CLASSES = {
  tide: {
    label: 'Tide Giant',
    colour: '#57b7e8',
    deep: '#1d4e79',
    band: '#9fd8f2',
    glow: 'rgba(87,183,232,0.35)',
    blurb: 'A banded ocean giant, breathing with the tide.',
    data: [3, 5], specimens: [1, 2], salvage: [6, 14], relic: 0.05, hazard: 1,
  },
  glass: {
    label: 'Cinderglass World',
    colour: '#f2b04e',
    deep: '#8a5416',
    band: '#ffd98f',
    glow: 'rgba(242,176,78,0.35)',
    blurb: 'A vitrified sphere, still warm from its burning.',
    data: [2, 4], specimens: [0, 1], salvage: [10, 20], relic: 0.14, hazard: 2,
  },
  choir: {
    label: 'Choir Moon',
    colour: '#cfd8ec',
    deep: '#5d6f94',
    band: '#ffffff',
    glow: 'rgba(207,216,236,0.32)',
    blurb: 'Ice that rings when the solar wind leans on it.',
    data: [4, 6], specimens: [1, 3], salvage: [4, 10], relic: 0.08, hazard: 1,
  },
  rust: {
    label: 'Rustfield World',
    colour: '#d96f4a',
    deep: '#7c3520',
    band: '#f09a76',
    glow: 'rgba(217,111,74,0.33)',
    blurb: 'Iron dunes under a thin, coughing sky.',
    data: [2, 3], specimens: [1, 2], salvage: [8, 16], relic: 0.06, hazard: 2,
  },
  reef: {
    label: 'Reef World',
    colour: '#4fd8c2',
    deep: '#14665a',
    band: '#a5f0e2',
    glow: 'rgba(79,216,194,0.33)',
    blurb: 'Shallow teal seas over living stone.',
    data: [3, 5], specimens: [2, 4], salvage: [5, 12], relic: 0.04, hazard: 1,
  },
  hulk: {
    label: 'Hollow Hulk',
    colour: '#b9a7d9',
    deep: '#4c3d6e',
    band: '#ddd0f5',
    glow: 'rgba(185,167,217,0.30)',
    blurb: 'A dead ship, still holding its last heading.',
    data: [2, 4], specimens: [0, 1], salvage: [14, 26], relic: 0.22, hazard: 3,
  },
  bell: {
    label: 'Signal Source',
    colour: '#ffe9a8',
    deep: '#8a6d1f',
    band: '#fff6d8',
    glow: 'rgba(255,233,168,0.45)',
    blurb: 'Where the Ninth Bell tolls from. It is listening.',
    data: [6, 9], specimens: [0, 0], salvage: [0, 0], relic: 0, hazard: 2,
  },
};

// What a survey can bring home, priced per unit at Bellfast.
export const CARGO_GOODS = [
  { name: 'Glasspearl', price: 24 },
  { name: 'Choir Ice', price: 17 },
  { name: 'Reef Coral', price: 21 },
  { name: 'Rust Ingots', price: 13 },
  { name: 'Tide Kelp', price: 11 },
  { name: 'Hulk Plating', price: 28 },
];

// ---- chapters --------------------------------------------------------------
export const CHAPTERS = [
  {
    name: 'Chapter I — First Soundings',
    objective: 'Chart 5 sites of the Threnody Expanse',
    until: 5,
  },
  {
    name: 'Chapter II — Across the Pale Line',
    objective: 'Chart 12 sites and recover 2 bell relics',
    until: 12,
  },
  {
    name: 'Chapter III — The Ninth Bell',
    objective: 'Reach the signal source and answer the bell',
    until: 21,
  },
];

// ---- station contracts -------------------------------------------------------
export const CONTRACTS = [
  { id: 'glass', text: 'Chart 3 Cinderglass', need: 3, kind: 'glass', reward: 140 },
  { id: 'relics', text: 'Recover 2 bell relics', need: 2, kind: 'relic', reward: 220 },
  { id: 'rim', text: 'Chart 6 beyond Pale Line', need: 6, kind: 'rim', reward: 180 },
];

// ---- the storm wall: the expanse's one advancing pressure --------------------
// A wall of glass-storm sweeps the chart from rim to rim. It is drawn on the
// chart, it shoves the ship in flight, and when it bears down on the
// Wrenlight it forces a priced decision.
export const STORM = {
  width: 800,       // world units across the band
  speed: 6,         // world units per second, rimward
  startX: 6000,     // where a fresh wall gathers, past the far rim
};

// ---- priced decisions ----------------------------------------------------------
// Each decision is two buttons with the consequences printed on them.
export const DECISIONS = {
  storm: {
    title: 'GLASS STORM WALL',
    voice: 'OKAFOR: "Glass all the way up, Captain."',
    a: { label: 'RIDE IT OUT', sub: 'FREE · HULL −6 · +120 SCORE' },
    b: { label: 'BURN CLEAR', sub: '−14 FUEL · SAFE PASSAGE' },
  },
  hulk: {
    title: 'THE HULK ASKS A QUESTION',
    voice: 'IHARA: "Sealed holds are never empty."',
    a: { label: 'STRIP HER', sub: '+18–30 CR NOW · NO RELIC' },
    b: { label: 'SEARCH HER PROPERLY', sub: '−6 POWER · RELIC CHANCE UP' },
  },
};

// ---- ambient events (the top-bar banner rotates through these) ---------------
export const EVENTS = [
  { text: 'Glass storm crossing the Cinderglass Reach — drift rising', icon: 'STORM' },
  { text: 'Choir resonance: the moons are singing in fifths', icon: 'CHOIR' },
  { text: 'The Ninth Bell tolled early — Runa is taking notes', icon: 'BELL' },
  { text: 'Tide surge at Threnos — the rings are standing up', icon: 'TIDE' },
  { text: 'Bellfast reports a freighter overdue by two sols', icon: 'PORT' },
  { text: 'Solar wind calm — long burns are cheap today', icon: 'CALM' },
];
