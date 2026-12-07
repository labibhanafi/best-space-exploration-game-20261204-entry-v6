// render.js — everything the eye meets. This entry's signature is the
// CHART-FIRST deck: the great sector chart of the Threnody Expanse fills
// most of the frame — named systems, routes with their fuel priced in,
// the Pale Line, and the glass storm wall advancing across it — while the
// flight scene lives in a small live inset and the right-hand column
// carries the standing decision, the verb panel, the contracts and the
// hold. Type is set large throughout: nothing on this deck is small.

import {
  CHAPTERS, CLASSES, CONTRACTS, STORM, TITLE, WORLD_H, WORLD_W,
} from './config.js';
import { mulberry32, siteRng } from './random.js';
import { stormEdge } from './main.js';

// ---- palette: teal slate and coral, no gold-on-navy -------------------------
const INK = '#eef7f2';
const DIM = '#a8c4bb';
const FAINT = '#6f8f86';
const PANEL = 'rgba(9,22,27,0.88)';
const EDGE = 'rgba(140,220,190,0.35)';
const ACCENT = '#ff8a66';   // coral
const MINT = '#5eeaa0';
const SKY = '#6ec3ff';
const BAD = '#ff7a6b';
const GOOD = '#7ce38b';

const F_TITLE = '700 26px "Segoe UI", system-ui, sans-serif';
const F_FIG = '24px Consolas, Menlo, monospace';
const F_CHAP = '700 20px "Segoe UI", system-ui, sans-serif';
const F_BODY = '18px "Segoe UI", system-ui, sans-serif';
const F_BODY_B = '600 18px "Segoe UI", system-ui, sans-serif';
const F_NAME = '700 17px "Segoe UI", system-ui, sans-serif';
const F_SMALL = '17px "Segoe UI", system-ui, sans-serif';
const F_MONO = '18px Consolas, Menlo, monospace';

// ---- layout -------------------------------------------------------------------
export const TOP_H = 46;
const CHART = { x: 0, y: TOP_H, w: 900, h: 800 - TOP_H };
const PLOT = { x: 20, y: 112, scale: 0.155 };
PLOT.w = WORLD_W * PLOT.scale;
PLOT.h = WORLD_H * PLOT.scale;
const COL_X = 908;
const COL_W = 364;
const INSET = { x: COL_X + 4, y: TOP_H + 8, w: COL_W - 8, h: 236 };

function chartPt(wx, wy) {
  return [PLOT.x + wx * PLOT.scale, PLOT.y + wy * PLOT.scale];
}

// ---- nebula wash for the chart ground -----------------------------------------
let nebulaTile = null;
function makeNebula() {
  const c = document.createElement('canvas');
  c.width = 1600;
  c.height = 1000;
  const g = c.getContext('2d');
  g.fillStyle = '#15252d';
  g.fillRect(0, 0, c.width, c.height);
  const rng = mulberry32(4177);
  const hues = ['30,170,155', '225,110,150', '130,105,225', '85,195,125', '235,175,85', '70,175,235', '240,130,90'];
  for (let i = 0; i < 175; i++) {
    const x = rng() * c.width;
    const y = rng() * c.height;
    const r = 60 + rng() * 200;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const col = hues[Math.floor(rng() * hues.length)];
    grad.addColorStop(0, `rgba(${col},${0.10 + rng() * 0.11})`);
    grad.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 18; i++) {
    const x = rng() * c.width;
    const y = rng() * c.height;
    const r = 16 + rng() * 44;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(240,250,255,0.10)');
    grad.addColorStop(1, 'rgba(240,250,255,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return c;
}

function drawStarsIn(ctx, view) {
  const cell = 230;
  const x0 = Math.floor((view.camX - view.w / 2 / view.zoom) / cell) - 1;
  const x1 = Math.floor((view.camX + view.w / 2 / view.zoom) / cell) + 1;
  const y0 = Math.floor((view.camY - view.h / 2 / view.zoom) / cell) - 1;
  const y1 = Math.floor((view.camY + view.h / 2 / view.zoom) / cell) + 1;
  for (let cx = x0; cx <= x1; cx++) {
    for (let cy = y0; cy <= y1; cy++) {
      const rng = mulberry32(((cx * 73856093) ^ (cy * 19349663)) >>> 0);
      for (let i = 0; i < 3; i++) {
        const wx = cx * cell + rng() * cell;
        const wy = cy * cell + rng() * cell;
        const [sx, sy] = viewPt(view, wx, wy);
        const b = 0.25 + rng() * 0.75;
        ctx.fillStyle = `rgba(235,245,255,${b.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, rng() < 0.12 ? 1.9 : 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function viewPt(view, wx, wy) {
  return [view.x + view.w / 2 + (wx - view.camX) * view.zoom, view.y + view.h / 2 + (wy - view.camY) * view.zoom];
}

function inView(view, sx, sy, pad) {
  return sx > view.x - pad && sx < view.x + view.w + pad && sy > view.y - pad && sy < view.y + view.h + pad;
}

// ---- planet painters (flight inset) ----------------------------------------------
function sphereBase(ctx, sx, sy, r, spec) {
  const grad = ctx.createRadialGradient(sx - r * 0.4, sy - r * 0.45, r * 0.15, sx, sy, r * 1.05);
  grad.addColorStop(0, spec.band);
  grad.addColorStop(0.45, spec.colour);
  grad.addColorStop(1, spec.deep);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
}

function shade(ctx, sx, sy, r) {
  const grad = ctx.createRadialGradient(sx + r * 0.55, sy + r * 0.6, r * 0.2, sx + r * 0.3, sy + r * 0.3, r * 1.5);
  grad.addColorStop(0, 'rgba(4,10,14,0.40)');
  grad.addColorStop(0.55, 'rgba(4,10,14,0.10)');
  grad.addColorStop(1, 'rgba(4,10,14,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
}

function ringSystem(ctx, sx, sy, r, tilt, colour) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-0.32);
  ctx.scale(1, tilt);
  for (const [rr, w, a] of [[1.45, 10, 0.5], [1.72, 16, 0.34], [2.05, 7, 0.22]]) {
    ctx.strokeStyle = `rgba(${colour},${a})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(0, 0, r * rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

const PAINTERS = {
  tide(ctx, site, sx, sy, r) {
    const spec = CLASSES.tide;
    ringSystem(ctx, sx, sy, r, 0.30, '190,225,250');
    sphereBase(ctx, sx, sy, r, spec);
    const rng = siteRng(site.seed);
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 7; i++) {
      const yy = sy - r + (i + 0.5) * (2 * r / 7);
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(10,40,80,0.13)';
      ctx.beginPath();
      ctx.ellipse(sx, yy, r * 1.02, r * 0.10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      const a = rng() * Math.PI * 2;
      const d = rng() * r * 0.62;
      ctx.strokeStyle = 'rgba(255,255,255,0.20)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.8, 6 + rng() * 10, 0, Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.restore();
    shade(ctx, sx, sy, r);
  },
  glass(ctx, site, sx, sy, r) {
    const spec = CLASSES.glass;
    sphereBase(ctx, sx, sy, r, spec);
    const rng = siteRng(site.seed);
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(70,34,4,0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      let px = sx + (rng() - 0.5) * r * 1.4;
      let py = sy + (rng() - 0.5) * r * 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let s = 0; s < 4; s++) {
        px += (rng() - 0.5) * r * 0.5;
        py += (rng() - 0.5) * r * 0.5;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = 'rgba(255,240,200,0.35)';
      ctx.beginPath();
      ctx.arc(sx + (rng() - 0.5) * r * 1.6, sy + (rng() - 0.5) * r * 1.6, 1.6 + rng() * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    shade(ctx, sx, sy, r);
  },
  choir(ctx, site, sx, sy, r) {
    const spec = CLASSES.choir;
    sphereBase(ctx, sx, sy, r, spec);
    const rng = siteRng(site.seed);
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = 'rgba(70,86,120,0.30)';
      ctx.beginPath();
      ctx.arc(sx + (rng() - 0.5) * r * 1.7, sy + (rng() - 0.5) * r * 1.7, 2 + rng() * r * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(sx, sy, r * (0.3 + i * 0.2), rng() * 2, rng() * 2 + 1.6);
      ctx.stroke();
    }
    ctx.restore();
    shade(ctx, sx, sy, r);
    ctx.strokeStyle = 'rgba(207,216,236,0.30)';
    ctx.lineWidth = 1.4;
    for (const rr of [1.3, 1.55]) {
      ctx.beginPath();
      ctx.arc(sx, sy, r * rr, 0, Math.PI * 2);
      ctx.stroke();
    }
  },
  rust(ctx, site, sx, sy, r) {
    const spec = CLASSES.rust;
    sphereBase(ctx, sx, sy, r, spec);
    const rng = siteRng(site.seed);
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 8; i++) {
      ctx.strokeStyle = 'rgba(90,36,18,0.35)';
      ctx.lineWidth = 2 + rng() * 3;
      ctx.beginPath();
      ctx.arc(sx + (rng() - 0.5) * r, sy + (rng() - 0.5) * r * 1.2, r * (0.2 + rng() * 0.4), 0.2, Math.PI - 0.4);
      ctx.stroke();
    }
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = 'rgba(60,22,10,0.28)';
      ctx.beginPath();
      ctx.ellipse(sx + (rng() - 0.5) * r * 1.5, sy + (rng() - 0.5) * r * 1.5, r * 0.16, r * 0.09, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    shade(ctx, sx, sy, r);
  },
  reef(ctx, site, sx, sy, r) {
    const spec = CLASSES.reef;
    sphereBase(ctx, sx, sy, r, spec);
    const rng = siteRng(site.seed);
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(220,255,244,0.30)' : 'rgba(10,80,66,0.30)';
      ctx.beginPath();
      ctx.ellipse(sx + (rng() - 0.5) * r * 1.7, sy + (rng() - 0.5) * r * 1.7, 3 + rng() * r * 0.10, 2 + rng() * r * 0.05, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    shade(ctx, sx, sy, r);
  },
  hulk(ctx, site, sx, sy, r, S) {
    const rng = siteRng(site.seed);
    const ang = (site.seed % 628) / 100 + S.time * 0.02;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    ctx.fillStyle = '#8d7fb3';
    ctx.strokeStyle = '#574a7d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 1.5, -r * 0.34);
    ctx.lineTo(-r * 0.2, -r * 0.5);
    ctx.lineTo(-r * 0.1, r * 0.42);
    ctx.lineTo(-r * 1.3, r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.35, -r * 0.4);
    ctx.lineTo(r * 1.5, -r * 0.16);
    ctx.lineTo(r * 1.35, r * 0.38);
    ctx.lineTo(r * 0.3, r * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(221,208,245,0.5)';
    for (let i = 0; i < 6; i++) ctx.fillRect(-r * 1.3 + i * r * 0.22, -r * 0.08, r * 0.1, r * 0.12);
    ctx.restore();
    const blink = (Math.sin(S.time * 2.4 + site.seed) > 0.55);
    ctx.fillStyle = blink ? '#ffd9d0' : 'rgba(255,217,208,0.25)';
    ctx.beginPath();
    ctx.arc(sx + r * 0.9, sy - r * 0.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(185,167,217,0.5)';
    for (let i = 0; i < 8; i++) {
      const a = rng() * Math.PI * 2;
      const d = r * (1.2 + rng() * 0.9);
      ctx.fillRect(sx + Math.cos(a) * d, sy + Math.sin(a) * d, 3, 3);
    }
  },
  bell(ctx, site, sx, sy, r, S) {
    const pulse = (S.time % 6) / 6;
    ctx.strokeStyle = `rgba(255,233,168,${0.5 * (1 - pulse)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, r * (0.6 + pulse * 2.4), 0, Math.PI * 2);
    ctx.stroke();
    for (const [rr, a] of [[0.55, 0.85], [0.85, 0.6], [1.18, 0.4]]) {
      ctx.strokeStyle = `rgba(255,233,168,${a})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(sx, sy, r * rr, 0, Math.PI * 2);
      ctx.stroke();
    }
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 0.5);
    grad.addColorStop(0, 'rgba(255,246,216,0.95)');
    grad.addColorStop(1, 'rgba(255,233,168,0.05)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,168,0.75)';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * r * 1.3, sy + Math.sin(a) * r * 1.3);
      ctx.lineTo(sx + Math.cos(a) * r * 1.48, sy + Math.sin(a) * r * 1.48);
      ctx.stroke();
    }
  },
};

// ---- the flight inset: the Wrenlight's own window, small and live --------------
function drawInsetShip(ctx, view, S) {
  const [sx, sy] = viewPt(view, S.ship.x, S.ship.y);
  for (const p of S.trail) {
    const [px, py] = viewPt(view, p.x, p.y);
    ctx.fillStyle = `rgba(140,220,255,${(p.age * 0.5).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px, py, 2.4 * p.age + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(S.ship.angle);
  const z = view.zoom;
  if (S.ship.thrusting) {
    const fl = (26 + Math.sin(S.time * 41) * 6 + Math.sin(S.time * 97.3) * 4) * z;
    const grad = ctx.createLinearGradient(-30 * z, 0, (-30 - fl) * 1.7, 0);
    grad.addColorStop(0, 'rgba(255,240,200,0.95)');
    grad.addColorStop(0.4, 'rgba(255,160,60,0.8)');
    grad.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-28 * z, -6 * z);
    ctx.lineTo((-30 - fl) * z, 0);
    ctx.lineTo(-28 * z, 6 * z);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e6eef4';
  ctx.strokeStyle = '#54707e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(34 * z, 0);
  ctx.lineTo(8 * z, -9 * z);
  ctx.lineTo(-24 * z, -11 * z);
  ctx.lineTo(-32 * z, -4 * z);
  ctx.lineTo(-32 * z, 4 * z);
  ctx.lineTo(-24 * z, 11 * z);
  ctx.lineTo(8 * z, 9 * z);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = SKY;
  ctx.beginPath();
  ctx.ellipse(12 * z, 0, 9 * z, 4.6 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ACCENT;
  ctx.fillRect(-6 * z, -2 * z, 14 * z, 4 * z);
  ctx.fillStyle = '#b8ccd4';
  ctx.beginPath();
  ctx.moveTo(-20 * z, -10 * z);
  ctx.lineTo(-34 * z, -20 * z);
  ctx.lineTo(-28 * z, -4 * z);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-20 * z, 10 * z);
  ctx.lineTo(-34 * z, 20 * z);
  ctx.lineTo(-28 * z, 4 * z);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawInset(ctx, S, world) {
  const view = { ...INSET, camX: S.cam.x, camY: S.cam.y, zoom: 1.0 };
  ctx.save();
  ctx.beginPath();
  ctx.rect(INSET.x, INSET.y, INSET.w, INSET.h);
  ctx.clip();
  ctx.fillStyle = '#15252d';
  ctx.fillRect(INSET.x, INSET.y, INSET.w, INSET.h);
  if (nebulaTile) {
    const ox = ((-view.camX * 0.16) % 1600 + 1600) % 1600;
    const oy = ((-view.camY * 0.16) % 1000 + 1000) % 1000;
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        ctx.drawImage(nebulaTile, INSET.x + ox + ix * 1600 - 1600, INSET.y + oy + iy * 1000 - 1000);
      }
    }
  }
  drawStarsIn(ctx, view);
  // the station, if it shares this sky
  {
    const [sx, sy] = viewPt(view, world.station.x, world.station.y);
    const r = world.station.radius * view.zoom;
    if (inView(view, sx, sy, r * 2 + 40)) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(S.time * 0.05);
      ctx.strokeStyle = '#d9b45c';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(217,180,92,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f0d896';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  for (const belt of world.belts) {
    for (const rock of belt.rocks) {
      const [sx, sy] = viewPt(view, rock.x, rock.y);
      if (!inView(view, sx, sy, 50)) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rock.seed % 6 + S.time * rock.spin * 0.1);
      ctx.fillStyle = '#77685c';
      ctx.beginPath();
      const rng = siteRng(rock.seed);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const rr = rock.radius * (0.7 + rng() * 0.5);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  if (S.scanT < 1) {
    const [sx, sy] = viewPt(view, S.ship.x, S.ship.y);
    ctx.strokeStyle = `rgba(140,220,255,${0.65 * (1 - S.scanT)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, S.scanRadius * S.scanT * view.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const site of world.sites) {
    if (!site.revealed) continue;
    const [sx, sy] = viewPt(view, site.x, site.y);
    const r = site.radius * view.zoom;
    if (!inView(view, sx, sy, r * 2.6 + 40)) continue;
    const spec = CLASSES[site.cls];
    ctx.fillStyle = spec.glow;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 1.22, 0, Math.PI * 2);
    ctx.fill();
    PAINTERS[site.cls](ctx, site, sx, sy, r, S);
    if (S.survey && S.survey.site === site) {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sx, sy, r + 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(sx, sy, r + 16, -Math.PI / 2, -Math.PI / 2 + S.survey.progress * Math.PI * 2);
      ctx.stroke();
    }
  }
  drawInsetShip(ctx, view, S);
  ctx.restore();
  if (S.inStorm) { // the wall is on top of the ship: the inset rim burns coral
    ctx.strokeStyle = 'rgba(255,110,80,0.85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(INSET.x + 1, INSET.y + 1, INSET.w - 2, INSET.h - 2);
  } else {
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 1;
    ctx.strokeRect(INSET.x + 0.5, INSET.y + 0.5, INSET.w - 1, INSET.h - 1);
  }
  if (S.auto && S.phase === 'play') {
    ctx.font = '15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(238,247,242,0.75)';
    ctx.fillText('AUTOPILOT', INSET.x + INSET.w - 8, INSET.y + INSET.h - 8);
  }
}

// ---- the great chart --------------------------------------------------------------
function drawChart(ctx, S, world) {
  // ground: nebula wash over teal slate, colour across the whole frame
  ctx.fillStyle = '#15252d';
  ctx.fillRect(CHART.x, CHART.y, CHART.w, CHART.h);
  if (nebulaTile) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(CHART.x, CHART.y, CHART.w, CHART.h);
    ctx.clip();
    ctx.globalAlpha = 0.85;
    ctx.drawImage(nebulaTile, -120, 30, 1250, 782);
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(PLOT.x - 14, PLOT.y - 8, PLOT.w + 28, PLOT.h + 16);
  ctx.clip();
  // chart grid
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let gx = PLOT.x; gx <= PLOT.x + PLOT.w; gx += 100) {
    ctx.beginPath();
    ctx.moveTo(gx, PLOT.y - 8);
    ctx.lineTo(gx, PLOT.y + PLOT.h + 8);
    ctx.stroke();
  }
  for (let gy = PLOT.y; gy <= PLOT.y + PLOT.h; gy += 100) {
    ctx.beginPath();
    ctx.moveTo(PLOT.x - 14, gy);
    ctx.lineTo(PLOT.x + PLOT.w + 14, gy);
    ctx.stroke();
  }
  // the Pale Line
  const [lineX] = chartPt(WORLD_W * 0.52, 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(lineX, PLOT.y - 6);
  ctx.lineTo(lineX, PLOT.y + PLOT.h + 6);
  ctx.stroke();
  ctx.setLineDash([]);

  // the storm wall: a hatched coral band with a burning leading edge
  const edgeX = PLOT.x + stormEdge(S) * PLOT.scale;
  const trailX = PLOT.x + (S.storm.x + STORM.width / 2) * PLOT.scale;
  if (trailX > PLOT.x - 14 && edgeX < PLOT.x + PLOT.w + 14) {
    const bx = Math.max(edgeX, PLOT.x - 14);
    const bw = Math.min(trailX, PLOT.x + PLOT.w + 14) - bx;
    ctx.fillStyle = 'rgba(255,110,80,0.16)';
    ctx.fillRect(bx, PLOT.y - 8, bw, PLOT.h + 16);
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx, PLOT.y - 8, bw, PLOT.h + 16);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,140,100,0.35)';
    ctx.lineWidth = 1.4;
    for (let hx = bx - PLOT.h; hx < bx + bw; hx += 16) {
      ctx.beginPath();
      ctx.moveTo(hx, PLOT.y + PLOT.h + 8);
      ctx.lineTo(hx + PLOT.h + 16, PLOT.y - 8);
      ctx.stroke();
    }
    // glass shards adrift in the band — fixed by index hash, so the wall
    // is broken glass, not wallpaper, and never flickers between frames
    for (let i = 0; i < 16; i++) {
      const rnd = (k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
      const sx = bx + rnd(1) * bw;
      const sy = PLOT.y + rnd(2) * PLOT.h;
      const s1 = 10 + rnd(3) * 26;
      const s2 = 6 + rnd(4) * 18;
      ctx.fillStyle = `rgba(255,190,170,${0.05 + rnd(5) * 0.07})`;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + s1, sy + s2 * 0.4);
      ctx.lineTo(sx + s1 * 0.3, sy + s2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,210,190,0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
    // the wall names itself along its trailing edge
    if (bw > 60) {
      ctx.save();
      ctx.translate(Math.min(trailX, PLOT.x + PLOT.w + 14) - 12, PLOT.y + PLOT.h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.font = F_NAME;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,196,175,0.85)';
      ctx.fillText('G L A S S   S T O R M', 0, 5);
      ctx.restore();
    }
    if (edgeX >= PLOT.x - 14 && edgeX <= PLOT.x + PLOT.w + 14) {
      ctx.strokeStyle = '#ff8a66';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(edgeX, PLOT.y - 8);
      ctx.lineTo(edgeX, PLOT.y + PLOT.h + 8);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,138,102,0.4)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(edgeX, PLOT.y - 8);
      ctx.lineTo(edgeX, PLOT.y + PLOT.h + 8);
      ctx.stroke();
    }
  }

  // routes: to the objective in mint, to Bellfast in slate
  const [shipX, shipY] = chartPt(S.ship.x, S.ship.y);
  const route = (target, colour) => {
    if (!target) return;
    const [tx, ty] = chartPt(target.x, target.y);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(shipX, shipY);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
  };
  route(world.station, 'rgba(168,196,187,0.55)');
  route(S.objectiveSite, 'rgba(94,234,160,0.85)');
  if (S.waypoint && S.waypoint !== S.objectiveSite) route(S.waypoint, 'rgba(255,196,107,0.7)');

  // systems
  S.ui.chartNodes = [];
  const labelRects = [];
  const labelJobs = [];
  for (const site of world.sites) {
    const [x, y] = chartPt(site.x, site.y);
    const spec = CLASSES[site.cls];
    if (!site.revealed) {
      ctx.fillStyle = 'rgba(230,242,255,0.35)';
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    const r = site.cls === 'tide' && site.radius > 200 ? 22 : 8 + site.radius / 18;
    ctx.fillStyle = spec.glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
    ctx.fill();
    // a shaded world, not a flat dot: gradient sphere with a terminator,
    // so every system on the chart reads as a place
    sphereBase(ctx, x, y, r, spec);
    shade(ctx, x, y, r);
    if (site.cls === 'tide' || site.cls === 'bell') { // a ring around the great ones
      ctx.strokeStyle = spec.colour;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.7, r * 0.55, -0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (site.charted) {
      ctx.strokeStyle = GOOD;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(x, y, r + 6, S.time * 0.2, S.time * 0.2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 1;
    }
    // the name is placed in the label phase below, once every world is
    // drawn — so no planet ever paints over a name, and names are placed
    // against the full field, not just the neighbours already drawn
    ctx.font = F_NAME;
    const labelW = ctx.measureText(site.name.toUpperCase()).width;
    let flip = (site.id % 2 === 1) || (x + r + 12 + labelW > PLOT.x + PLOT.w);
    if (flip && x - r - 10 - labelW < 4) flip = false; // never write off the chart's edge
    labelJobs.push({ site, x, y, r, labelW, flip });
    S.ui.chartNodes.push({ site, x, y, r: Math.max(16, r + 4) });
  }
  // Bellfast's ground is spoken for before any site name is placed
  {
    const [bx, by] = chartPt(world.station.x, world.station.y);
    ctx.font = F_NAME;
    const bw0 = ctx.measureText('BELLFAST').width;
    labelRects.push({ x0: bx + 10, x1: bx + 22 + bw0, y0: by - 9, y1: by + 12 });
  }
  // label phase: every name gets the clearest ground on offer. Candidates
  // walk both sides of the world and step up or down a line at a time; a
  // plate that would cover a neighbour's name or another world's heart
  // costs dear, so crowded ground spreads instead of stacking.
  const [shipCx, shipCy] = chartPt(S.ship.x, S.ship.y);
  const hearts = labelJobs.map((j) => ({ x: j.x, y: j.y }));
  for (const job of labelJobs) {
    const { site, x, y, r, labelW } = job;
    let best = null;
    for (const side of [job.flip, !job.flip]) {
      const lx = side ? x - r - 10 : x + r + 10;
      const rx0 = side ? lx - labelW : lx;
      if (rx0 - 6 < PLOT.x - 12 || rx0 + labelW + 6 > PLOT.x + PLOT.w + 12) continue;
      for (const dy of [0, 20, -20, 40, -40, 60]) {
        const ly = y + 6 + dy;
        const rect = { x0: rx0 - 6, x1: rx0 + labelW + 6, y0: ly - 15, y1: ly + 6 };
        let score = 0;
        for (const rc of labelRects) {
          if (rect.x0 < rc.x1 && rect.x1 > rc.x0 && rect.y0 < rc.y1 && rect.y1 > rc.y0) score += 3;
        }
        for (const h of hearts) {
          if (h.x === x && h.y === y) continue;
          if (h.x > rect.x0 - 2 && h.x < rect.x1 + 2 && h.y > rect.y0 - 2 && h.y < rect.y1 + 2) score += 1;
        }
        if (shipCx > rect.x0 - 4 && shipCx < rect.x1 + 4 && shipCy > rect.y0 - 4 && shipCy < rect.y1 + 4) score += 3;
        if (!best || score < best.score) best = { score, side, lx, ly, rect };
        if (score === 0) break;
      }
      if (best && best.score === 0) break;
    }
    if (!best) continue;
    labelRects.push(best.rect);
    ctx.fillStyle = 'rgba(5,12,16,0.58)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(best.rect.x0, best.rect.y0, best.rect.x1 - best.rect.x0, best.rect.y1 - best.rect.y0, 5);
    else ctx.rect(best.rect.x0, best.rect.y0, best.rect.x1 - best.rect.x0, best.rect.y1 - best.rect.y0);
    ctx.fill();
    ctx.font = F_NAME;
    ctx.textAlign = best.side ? 'right' : 'left';
    ctx.fillStyle = site.charted ? INK : DIM;
    ctx.fillText(site.name.toUpperCase(), best.lx, best.ly);
    ctx.textAlign = 'left';
  }
  // Bellfast
  {
    const [x, y] = chartPt(world.station.x, world.station.y);
    ctx.fillStyle = '#f0d896';
    ctx.fillRect(x - 6, y - 6, 12, 12);
    ctx.strokeStyle = 'rgba(240,216,150,0.6)';
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = F_NAME;
    const bw = ctx.measureText('BELLFAST').width;
    ctx.fillStyle = 'rgba(5,12,16,0.58)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x + 10, y - 9, bw + 12, 21, 5);
    else ctx.rect(x + 10, y - 9, bw + 12, 21);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText('BELLFAST', x + 16, y + 6);
    S.ui.chartNodes.push({ site: world.station, x, y, r: 16 });
  }
  // the ship's mark
  ctx.save();
  ctx.translate(shipX, shipY);
  ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.3 * Math.sin(S.time * 4)})`;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(S.ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // chapter + route: the chart's own headline lines, set large on a
  // dark pill with a coral edge — the frame's anchor, read first
  ctx.textAlign = 'left';
  const chapter = CHAPTERS[S.chapter];
  const chapterText = `${chapter.name.toUpperCase()} · SOL ${S.sol} · CHARTED ${S.charted}/21`;
  let routeText;
  let routeColour = INK;
  if (S.objectiveSite) {
    const dObj = Math.hypot(S.objectiveSite.x - S.ship.x, S.objectiveSite.y - S.ship.y);
    const dSt = Math.hypot(world.station.x - S.ship.x, world.station.y - S.ship.y);
    const fObj = Math.max(1, Math.round(dObj / 118));
    const fSt = Math.max(1, Math.round(dSt / 118));
    const verdict = S.fuel >= fObj + 8 ? 'ENOUGH IN THE TANKS' : S.fuel >= fObj ? 'ENOUGH, BARELY' : 'NOT ENOUGH — BELLFAST FIRST';
    routeText = `ROUTE → ${S.objectiveSite.name.toUpperCase()} ≈${fObj} FUEL · BELLFAST ≈${fSt} FUEL — ${verdict}`;
    routeColour = S.fuel >= fObj ? INK : BAD;
  } else {
    routeText = 'ROUTE → NO CONTACT — SWEEP WITH E (SCAN)';
  }
  ctx.font = F_CHAP;
  const wChap = ctx.measureText(chapterText).width;
  ctx.font = F_BODY;
  const wRoute = ctx.measureText(routeText).width;
  const pillW = Math.max(wChap, wRoute) + 30;
  ctx.fillStyle = 'rgba(7,16,20,0.82)';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(PLOT.x - 10, 52, pillW, 58, 10);
  else ctx.rect(PLOT.x - 10, 52, pillW, 58);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,138,102,0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = ACCENT;
  ctx.font = F_CHAP;
  ctx.fillText(chapterText, PLOT.x, 74);
  ctx.font = F_BODY;
  ctx.fillStyle = routeColour;
  ctx.fillText(routeText, PLOT.x, 100);
  // the legend, one line, every class by its colour and short name
  const SHORT = { tide: 'TIDE', glass: 'GLASS', choir: 'CHOIR', rust: 'RUST', reef: 'REEF', hulk: 'HULK', bell: 'SIGNAL' };
  let lx = PLOT.x;
  const ly = 752;
  ctx.font = F_SMALL;
  for (const key of Object.keys(CLASSES)) {
    const spec = CLASSES[key];
    ctx.fillStyle = spec.colour;
    ctx.beginPath();
    ctx.arc(lx + 6, ly - 5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = DIM;
    const label = SHORT[key];
    ctx.fillText(label, lx + 18, ly);
    lx += 18 + ctx.measureText(label).width + 22;
  }
  // the logue, one line, the latest word from the ship
  const last = S.log[S.log.length - 1];
  if (last) {
    ctx.font = 'italic 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#cfe8dc';
    const text = `LOG — ${last.text}`;
    ctx.fillText(text.length > 96 ? text.slice(0, 95) + '…' : text, PLOT.x, 782);
  }
}

// ---- shared bits ---------------------------------------------------------------------
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function wrapText(ctx, text, x, y, w, lineH, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > w && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++;
      if (lines >= maxLines) return lines;
      line = word;
    } else line = test;
  }
  if (lines < maxLines) {
    ctx.fillText(line, x, y + lines * lineH);
    lines++;
  }
  return lines;
}

function fmtClock(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function cargoUsed(S) {
  return S.cargo.reduce((sum, item) => sum + item.units, 0);
}
export function cargoValue(S) {
  return S.cargo.reduce((sum, item) => sum + item.units * item.price, 0);
}

// ---- the top bar ---------------------------------------------------------------------
function drawTopBar(ctx, S) {
  ctx.fillStyle = 'rgba(9,20,25,0.95)';
  ctx.fillRect(0, 0, 1280, TOP_H);
  ctx.strokeStyle = EDGE;
  ctx.beginPath();
  ctx.moveTo(0, TOP_H - 0.5);
  ctx.lineTo(1280, TOP_H - 0.5);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = F_TITLE;
  ctx.fillText(TITLE, 14, 32);
  ctx.font = F_FIG;
  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.fillText(`SOL ${S.sol} · ${fmtClock(S.time)} · FUEL ${Math.round(S.fuel)} · HULL ${Math.round(S.hull)} · ${S.credits} CR · SCORE ${S.score}`, 1266, 31);
  ctx.textAlign = 'left';
}

// ---- the decision panel: two priced doors ---------------------------------------------
function drawDecision(ctx, S) {
  const x = COL_X;
  const y = 298;
  const w = COL_W;
  const h = 178;
  panel(ctx, x, y, w, h);
  S.ui.decisionA = null;
  S.ui.decisionB = null;
  ctx.textAlign = 'left';
  if (!S.decision) {
    ctx.fillStyle = DIM;
    ctx.font = F_CHAP;
    ctx.fillText('THE DECK IS QUIET', x + 12, y + 32);
    ctx.font = F_BODY;
    ctx.fillStyle = INK;
    const eta = Math.max(0, Math.round((stormEdge(S) - S.ship.x) / STORM.speed));
    ctx.fillText(eta > 0 && stormEdge(S) > S.ship.x
      ? `Storm wall: ${fmtClock(eta)} to the Wrenlight.`
      : 'Storm wall: astern of us, for now.', x + 12, y + 62);
    ctx.fillStyle = DIM;
    ctx.fillText('Decisions will be asked here,', x + 12, y + 118);
    ctx.fillText('and both doors carry a price.', x + 12, y + 142);
    return;
  }
  const d = S.decision;
  ctx.fillStyle = ACCENT;
  ctx.font = F_CHAP;
  const lines = wrapText(ctx, d.title, x + 12, y + 28, w - 24, 22, 2);
  // the crew's voice, one line under the title: a person, not a dialog box
  let voiceY = y + 28 + lines * 22;
  if (d.voice) {
    ctx.font = 'italic 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffd9c9';
    ctx.fillText(d.voice, x + 12, voiceY);
    voiceY += 2;
  }
  const by = Math.max(voiceY + 12, y + h - 94);
  const drawButton = (rect, key, opt) => {
    ctx.fillStyle = 'rgba(255,138,102,0.14)';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
    ctx.fillStyle = INK;
    ctx.font = F_BODY_B;
    ctx.fillText(`[${key}] ${opt.label}`, rect.x + 10, rect.y + 19);
    ctx.font = F_SMALL;
    ctx.fillStyle = '#ffd9c9';
    ctx.fillText(opt.sub, rect.x + 10, rect.y + 34);
    ctx.lineWidth = 1;
  };
  S.ui.decisionA = { x: x + 10, y: by, w: w - 20, h: 40 };
  S.ui.decisionB = { x: x + 10, y: by + 46, w: w - 20, h: 40 };
  drawButton(S.ui.decisionA, '1', d.a);
  drawButton(S.ui.decisionB, '2', d.b);
}

// ---- the verb panel: what the ship can do besides fly ----------------------------------
function drawVerbs(ctx, S, world) {
  const x = COL_X;
  const y = 484;
  const w = COL_W;
  const h = 84;
  panel(ctx, x, y, w, h);
  S.ui.verbJ = { x: x + 8, y: y + 30, w: w - 16, h: 26 };
  S.ui.verbK = { x: x + 8, y: y + 56, w: w - 16, h: 26 };
  ctx.textAlign = 'left';
  const near = world.sites.find((s) => s === S.survey?.site) ?? S.target;
  ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = INK;
  if (!near) {
    ctx.fillText('VERBS — NO CONTACT IN RANGE', x + 12, y + 24);
    ctx.font = F_SMALL;
    ctx.fillStyle = DIM;
    ctx.fillText('[E] SCAN THE DARK', x + 12, y + 52);
    return;
  }
  const d = Math.round(Math.hypot(near.x - S.ship.x, near.y - S.ship.y) / 10);
  const clsShort = CLASSES[near.cls].label.replace(/ (World|Giant|Moon)$/, '');
  ctx.fillText(`${near.name.toUpperCase()} · ${clsShort.toUpperCase()} · ${d} KM`, x + 12, y + 24);
  ctx.font = F_SMALL;
  ctx.fillStyle = MINT;
  let j = '[J] SURVEY';
  let k = '';
  if (near.cls === 'bell') j = S.bellReady ? '[J] ANSWER THE BELL' : '[J] SEALED — NOT YET';
  else if (near.cls === 'hulk') k = near.stripped ? '[K] STRIPPED BARE' : '[K] SALVAGE FOR CR';
  else k = S.time - (S.sampledAt[near.id] ?? -999) < 180 ? '[K] SAMPLED — LATER' : '[K] SAMPLE −4 FUEL';
  if (S.surveyLatch === near) j += ' · LATCHED';
  ctx.fillText(j, x + 12, y + 52);
  if (k) {
    ctx.fillStyle = SKY;
    ctx.fillText(k, x + 12, y + 78);
  }
}

// ---- contracts and cargo: the kept lines, set large --------------------------------------
function drawContracts(ctx, S) {
  const x = COL_X;
  const y = 576;
  const w = COL_W;
  panel(ctx, x, y, w, 104);
  ctx.font = F_SMALL;
  CONTRACTS.forEach((c, i) => {
    const st = S.contracts[c.id];
    const ly = y + 28 + i * 30;
    ctx.textAlign = 'left';
    ctx.fillStyle = st.paid ? GOOD : ACCENT;
    ctx.fillText(st.paid ? '✓' : '◈', x + 12, ly);
    ctx.fillStyle = INK;
    ctx.fillText(`${c.text} — ${c.reward}`, x + 34, ly);
    ctx.textAlign = 'right';
    ctx.fillStyle = st.paid ? GOOD : DIM;
    ctx.fillText(st.paid ? 'PAID' : `${Math.min(st.progress, c.need)}/${c.need}`, x + w - 12, ly);
  });
  ctx.textAlign = 'left';
}

function drawCargo(ctx, S) {
  const x = COL_X;
  const y = 688;
  const w = COL_W;
  panel(ctx, x, y, w, 64);
  ctx.textAlign = 'left';
  ctx.font = F_SMALL;
  if (S.cargo.length === 0) {
    ctx.fillStyle = DIM;
    ctx.fillText('HOLD EMPTY — SURVEY A WORLD', x + 12, y + 27);
    ctx.fillText('GOODS SELL AT BELLFAST (F)', x + 12, y + 52);
    return;
  }
  const shown = S.cargo.slice(0, 2).map((i) => `${i.name.replace('Hulk ', '').toUpperCase()} ×${i.units}`).join(' · ');
  const more = S.cargo.length > 2 ? ` +${S.cargo.length - 2}` : '';
  ctx.fillStyle = INK;
  ctx.fillText(`HOLD — ${shown}${more}`, x + 12, y + 27);
  ctx.fillStyle = ACCENT;
  ctx.fillText(`WORTH ${cargoValue(S)} CR · BAY ${cargoUsed(S)}/${S.cargoCap}U`, x + 12, y + 52);
}

function drawControls(ctx) {
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = FAINT;
  ctx.fillText('W THRUST · A/D TURN · E SCAN/SURVEY', COL_X + 4, 770);
  ctx.fillText('F DOCK · J/K VERBS · 1/2 CHOOSE', COL_X + 4, 790);
}

// ---- the discovery banner: one strong line over the chart --------------------------------
function drawBanner(ctx, S) {
  if (!S.banner || S.time > S.banner.until) return;
  const remain = S.banner.until - S.time;
  const age = S.banner.dur - remain;
  const alpha = Math.min(1, age / 0.3, remain / 0.5);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  const cx = CHART.x + CHART.w / 2;
  const cy = 300;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(9,22,27,0.72)';
  ctx.font = '700 30px "Segoe UI", system-ui, sans-serif';
  const w = Math.max(360, ctx.measureText(S.banner.title).width + 120);
  ctx.fillRect(cx - w / 2, cy - 38, w, 76);
  ctx.strokeStyle = 'rgba(255,138,102,0.7)';
  ctx.strokeRect(cx - w / 2 + 0.5, cy - 37.5, w - 1, 75);
  ctx.fillStyle = ACCENT;
  ctx.fillText(S.banner.title, cx, cy - 2);
  ctx.fillStyle = INK;
  ctx.font = F_BODY;
  ctx.fillText(S.banner.sub, cx, cy + 24);
  ctx.restore();
  ctx.textAlign = 'left';
}

// ---- the dock panel, laid over the chart ---------------------------------------------------
function drawDock(ctx, S, world) {
  const x = 120;
  const y = 168;
  const w = 702;
  const h = 464;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(x, y, w, 4);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${world.station.name.toUpperCase()} — DOCKED · ${S.credits} CR IN HAND`, x + 20, y + 36);
  const fuelCost = Math.ceil((100 - S.fuel) * 1.2);
  const hullCost = Math.ceil((100 - S.hull) * 1.5);
  const lines = [
    ['1', 'Refuel to full', S.fuel >= 99.5 ? 'TANKS FULL' : `${fuelCost} CR`],
    ['2', 'Repair hull to full', S.hull >= 99.5 ? 'HULL SOUND' : `${hullCost} CR`],
    ['3', 'Sell the whole hold', S.cargo.length ? `${cargoValue(S)} CR` : 'HOLD EMPTY'],
    ['4', `Engine upgrade — Lv ${S.upgrades.engine}`, S.upgrades.engine >= 3 ? 'MAX' : `${60 * S.upgrades.engine} CR`],
    ['5', `Scanner upgrade — Lv ${S.upgrades.scanner}`, S.upgrades.scanner >= 3 ? 'MAX' : `${55 * S.upgrades.scanner} CR`],
    ['6', `Plating upgrade — Lv ${S.upgrades.plating}`, S.upgrades.plating >= 3 ? 'MAX' : `${70 * S.upgrades.plating} CR`],
    ['7', `Cargo bay upgrade — Lv ${S.upgrades.bay}`, S.upgrades.bay >= 3 ? 'MAX' : `${45 * S.upgrades.bay} CR`],
  ];
  ctx.font = '19px "Segoe UI", system-ui, sans-serif';
  lines.forEach(([key, label, price], i) => {
    const ly = y + 78 + i * 30;
    ctx.fillStyle = ACCENT;
    ctx.fillText(`[${key}]`, x + 20, ly);
    ctx.fillStyle = INK;
    ctx.fillText(label, x + 58, ly);
    ctx.fillStyle = DIM;
    ctx.textAlign = 'right';
    ctx.fillText(price, x + w - 20, ly);
    ctx.textAlign = 'left';
  });
  const cy = y + 78 + lines.length * 30 + 16;
  ctx.font = F_BODY;
  ctx.fillStyle = DIM;
  ctx.fillText('CONTRACT BOARD', x + 20, cy);
  CONTRACTS.forEach((c, i) => {
    const st = S.contracts[c.id];
    ctx.fillStyle = st.paid ? GOOD : INK;
    const state = st.paid ? `PAID +${c.reward} CR` : `${Math.min(st.progress, c.need)}/${c.need}`;
    ctx.fillText(`${st.paid ? '✓' : '◈'} ${c.text} — ${state}`, x + 20, cy + 26 + i * 24);
  });
  ctx.fillStyle = ACCENT;
  ctx.font = F_BODY_B;
  ctx.fillText('[F] UNDOCK AND FLY', x + 20, y + h - 18);
}

// ---- end screens ------------------------------------------------------------------------------
function drawEndScreen(ctx, S) {
  ctx.fillStyle = 'rgba(9,20,25,0.88)';
  ctx.fillRect(CHART.x, CHART.y, CHART.w, CHART.h);
  const cx = CHART.x + CHART.w / 2;
  ctx.textAlign = 'center';
  if (S.phase === 'won') {
    ctx.fillStyle = ACCENT;
    ctx.font = '700 36px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('THE BELL ANSWERS', cx, 268);
    ctx.fillStyle = INK;
    ctx.font = F_BODY;
    ctx.fillText('The Wrenlight holds station in the Tolling Dark, and the Ninth Bell tolls once — for her.', cx, 306);
    ctx.fillText('The chart of the Threnody Expanse is complete, and every name on it was earned.', cx, 332);
  } else {
    ctx.fillStyle = BAD;
    ctx.font = '700 36px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(S.lostReason === 'wrecked' ? 'THE WRENLIGHT BREAKS UP' : 'ADRIFT IN THE THRENODY', cx, 268);
    ctx.fillStyle = INK;
    ctx.font = F_BODY;
    ctx.fillText(S.lostReason === 'wrecked'
      ? 'The hull gives way among the rocks. Bellfast logs the beacon, and then the quiet.'
      : 'Out of fuel and out of drift, the Wrenlight turns her face to the stars and waits.', cx, 306);
  }
  ctx.font = '20px Consolas, Menlo, monospace';
  ctx.fillStyle = DIM;
  const stats = [
    `SITES CHARTED  ${S.charted} / 21`,
    `DATA ${S.data} · SPECIMENS ${S.specimens} · RELICS ${S.relics}`,
    `CREDITS ${S.credits} CR · HOLD ${cargoValue(S)} CR`,
    `FINAL SCORE  ${S.score}`,
    `TIME  SOL ${S.sol} · ${fmtClock(S.time)}`,
  ];
  stats.forEach((line, i) => ctx.fillText(line, cx, 396 + i * 28));
  ctx.fillStyle = ACCENT;
  ctx.font = F_BODY_B;
  ctx.fillText('PRESS R TO FLY AGAIN', cx, 396 + stats.length * 28 + 26);
  ctx.textAlign = 'left';
}

// ---- the frame -----------------------------------------------------------------------------------
export function drawGame(ctx, S, world) {
  if (!nebulaTile) nebulaTile = makeNebula();
  ctx.fillStyle = '#16262c';
  ctx.fillRect(0, 0, 1280, 800);
  drawChart(ctx, S, world);
  drawInset(ctx, S, world);
  drawDecision(ctx, S);
  drawVerbs(ctx, S, world);
  drawContracts(ctx, S);
  drawCargo(ctx, S);
  drawControls(ctx);
  drawTopBar(ctx, S);
  drawBanner(ctx, S);
  if (S.docked) drawDock(ctx, S, world);
  if (S.phase !== 'play') drawEndScreen(ctx, S);
}
