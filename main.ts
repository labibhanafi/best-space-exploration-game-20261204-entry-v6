// main.ts — the hand-in for TIDEWARD SURVEY (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser plays offline, no build step, no network. This program copies
// game/ and screenshots/ to the output directory and writes dossier.json
// with the vendored make.fun library — the summary the judge reads.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

/**
 * A pre-flight walk of the copied tree, in this program's own words: every
 * breach of the scorer's caps it can see (entry count, total bytes, path
 * length, screenshot count and size), one line each. buildDossier stops at
 * its first refusal; this list is how a maker reads them all at once.
 */
function capBreaches(outDir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const gameDir = join(outDir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (dir: string, rel: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) {
        found.push(`game/${path}: path over ${caps.game_path_max_bytes} bytes`);
      }
      entries++;
      const full = join(dir, e.name);
      if (e.isDirectory()) walk(full, path);
      else if (e.isFile()) bytes += lstatSync(full).size;
      else found.push(`game/${path}: not a plain file or directory`);
    }
  };
  if (existsSync(gameDir)) walk(gameDir, '');
  else found.push('game/ is missing');
  if (entries > (caps.game_max_files ?? 993)) found.push(`game/ holds ${entries} entries (max ${caps.game_max_files})`);
  if (bytes > (caps.game_max_bytes ?? 50331648)) found.push(`game/ totals ${bytes} bytes (max ${caps.game_max_bytes})`);
  const shotsDir = join(outDir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'));
    if (shots.length > (caps.screenshots?.max ?? 4)) found.push(`screenshots/ holds ${shots.length} images (max ${caps.screenshots?.max})`);
    for (const e of shots) {
      const size = lstatSync(join(shotsDir, e.name)).size;
      if (size > (caps.screenshots?.max_bytes ?? 262144)) {
        found.push(`screenshots/${e.name} is ${size} bytes (max ${caps.screenshots?.max_bytes})`);
      }
    }
  }
  return found;
}

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses what the gate would:
// at most 4 screenshots of at most 256 KiB, at most 993 entries and 48 MiB
// under game/, no game path over 1,000 bytes, dossier text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const breaches = capBreaches(out, caps);
if (breaches.length > 0) {
  console.error(`main.ts: the copied tree breaches the scorer's caps (${breaches.length}):`);
  for (const line of breaches) console.error(`  ${line}`);
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`main.ts: dossier.json written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
