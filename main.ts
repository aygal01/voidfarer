// VOIDFARER — make.fun hand-in program (Node 22, standard library only).
//
// The game is plain static files under game/ (game/index.html and its ES
// modules, no library, no network request) plus 3–4 screenshots under
// screenshots/. This program copies both into /output and writes
// /output/dossier.json with the kit's vendored library, exactly the summary
// the judge reads. It runs twice in the grader and must write the same
// bytes both times, so it does nothing time- or environment-dependent.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this bounty: only text_max_bytes shapes the
// dossier's bytes; the others refuse an entry the scorer would refuse
// (more than 4 screenshots or one over 256 KiB; more than 993 files in
// game/ or 48 MiB of game files in all, or a path under game/ over
// 1000 bytes — game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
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

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  // Every refusal buildDossier would make, one line each: buildDossier
  // stops at the first, so this walk names the rest too.
  const lines: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  try {
    const seen: string[] = [];
    let entries = 0;
    let bytes = 0;
    const walk = (d: string, rel: string): void => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = rel === '' ? e.name : `${rel}/${e.name}`;
        entries++;
        if (Buffer.byteLength(p) > (caps.game_path_max_bytes ?? 1000)) {
          lines.push(`dossier cap: game/${p} is a path of ${n(Buffer.byteLength(p))} bytes`);
        }
        if (e.isDirectory()) walk(join(d, e.name), p);
        else if (e.isFile()) {
          bytes += lstatSync(join(d, e.name)).size;
          seen.push(p);
        } else lines.push(`dossier: game/${p} is a link or special file`);
      }
    };
    walk(gameDir, '');
    if (entries > (caps.game_max_files ?? 993)) lines.push(`dossier cap: game/ has ${n(entries)} entries (max ${n(caps.game_max_files ?? 993)})`);
    if (bytes > (caps.game_max_bytes ?? 50331648)) lines.push(`dossier cap: game/ is ${n(bytes)} bytes (max ${n(caps.game_max_bytes ?? 50331648)})`);
    if (!seen.includes('index.html')) lines.push('dossier: game/index.html is missing');
  } catch {
    lines.push('dossier: game/ cannot be read');
  }
  try {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) lines.push('dossier: screenshots/ holds no image');
    if (shots.length > (caps.screenshots?.max ?? 4)) lines.push(`dossier cap: screenshots/ has ${n(shots.length)} files`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > (caps.screenshots?.max_bytes ?? 262144)) lines.push(`dossier cap: screenshots/${name} is ${n(size)} bytes`);
    }
  } catch {
    lines.push('dossier: screenshots/ cannot be read');
  }
  if (lines.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    'main.ts: no dossier.json written: buildDossier refuses this entry:',
    ...lines.map((l) => `  ${l}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
