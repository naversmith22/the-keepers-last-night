// The Keeper's Last Night — entry program (Node 22, standard library only).
//
// The game itself is the game/ folder beside this file: plain static files a
// desktop browser loads offline (game/index.html, its stylesheet, and two ES
// modules; no library, no network request). This program hands the game in:
// it copies game/ and screenshots/ into the output directory and writes
// dossier.json there with the vendored make.fun library — the summary the
// judge reads (the screenshots, cover first, plus a text outline of the
// source). The scorer runs the same library on the same files and requires
// the dossier to match byte for byte, so this program adds nothing of its
// own to the output: no timestamps, no ordering of its own, nothing random.
//
// The game: a point-and-click mystery. You are the new lighthouse keeper on
// the night a storm lands. Search the cottage, unlock the cellar, fetch the
// oil, trim the wick, polish the lamp glass with sailcloth from the rowboat,
// and light the lamp before the storm meter reaches 100%; every click lets
// the weather closer, so intent wins and wandering loses.
//
// Play it locally:  node serve.ts   then open http://localhost:8080
// Build the dossier the way the grader does (MAKEFUN_OUTPUT_DIR stands in
// for /output outside the grader's container):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The bounty's gate caps. Only text_max_bytes shapes the dossier's bytes; the
// rest make this program refuse exactly what the scorer would refuse, so a
// clean local run means a clean scored run: at most 4 screenshots of at most
// 256 KiB each; game/ at most 993 entries and 48 MiB of files (993, not
// 1000, because /output itself is capped at 1000 entries and screenshots/
// plus dossier.json count beside game/); no path under game/ over 1000
// UTF-8 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  const shots = join(root, 'screenshots');
  if (existsSync(shots)) cpSync(shots, join(outDir, 'screenshots'), { recursive: true });
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
}

try {
  handIn();
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first refusal it meets. The grader keeps a
  // run's output from the entrant, so the local run is where refusals get
  // read: print every one of them, each with the path and the cap it broke.
  console.error(explainRefusals(outDir, caps, err));
  process.exitCode = 1;
}

// ---- refusal report -------------------------------------------------------
// Everything below only runs after buildDossier has refused. It re-walks the
// handed-in tree and lists each rule the entry breaks, in the same terms
// buildDossier uses, so one local run shows the whole repair list instead of
// one refusal per run.

const num = (v: number): string => v.toLocaleString('en-US');

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function listNames(path: string): string[] | null {
  try {
    return readdirSync(path);
  } catch {
    return null;
  }
}

// Walk game/ once, collecting what the caps are measured against: the entry
// count (files and directories alike, as the platform counts), the summed
// file bytes, and the facts the per-file rules need.
function surveyGame(gameDir: string, problems: string[]): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  const pending: string[] = [''];
  while (pending.length > 0) {
    const rel = pending.pop() as string;
    const names = listNames(rel === '' ? gameDir : join(gameDir, rel));
    if (names === null) {
      problems.push(`dossier: game/${rel === '' ? '' : `${rel}/`} cannot be read`);
      continue;
    }
    for (const name of names) {
      const path = rel === '' ? name : `${rel}/${name}`;
      entries += 1;
      const pathBytes = Buffer.byteLength(path);
      if (pathBytes > (caps.game_path_max_bytes as number)) {
        problems.push(`dossier cap: game/${path} is a path of ${num(pathBytes)} bytes (max ${num(caps.game_path_max_bytes as number)})`);
      }
      const st = lstatSync(join(gameDir, path));
      if (st.isDirectory()) {
        if (path === 'index.html') problems.push('dossier: game/index.html is a directory, not the page');
        pending.push(path);
      } else if (st.isFile()) {
        bytes += st.size;
        if (path === 'index.html' && st.size > INDEX_HTML_MAX_BYTES) {
          problems.push(`dossier cap: game/index.html is ${num(st.size)} bytes (max ${num(INDEX_HTML_MAX_BYTES)})`);
        }
      } else {
        problems.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  }
  return { entries, bytes };
}

function checkGame(gameDir: string, problems: string[]): void {
  if (!isDir(gameDir)) {
    problems.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
    return;
  }
  const { entries, bytes } = surveyGame(gameDir, problems);
  if (entries > (caps.game_max_files as number)) {
    problems.push(`dossier cap: game/ has ${num(entries)} files and directories (max ${num(caps.game_max_files as number)})`);
  }
  if (bytes > (caps.game_max_bytes as number)) {
    problems.push(`dossier cap: game/'s files come to ${num(bytes)} bytes (max ${num(caps.game_max_bytes as number)})`);
  }
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  }
}

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const SHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

function isImage(path: string): boolean {
  const head = readFileSync(path).subarray(0, 8);
  const png = PNG_MAGIC.every((b, i) => head[i] === b);
  const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  return png || jpeg;
}

function checkShots(shotsDir: string, problems: string[]): void {
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
    return;
  }
  const names = (listNames(shotsDir) ?? []).filter((n) => !n.startsWith('.')).sort();
  const maxShots = caps.screenshots?.max ?? 4;
  const maxBytes = caps.screenshots?.max_bytes ?? 262144;
  if (names.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (names.length > maxShots) {
    problems.push(`dossier cap: screenshots/ has ${num(names.length)} files (max ${num(maxShots)}): ${names.join(', ')}`);
  }
  for (const name of names) {
    const path = join(shotsDir, name);
    if (!SHOT_NAME.test(name)) {
      problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const size = lstatSync(path).size;
    if (size > maxBytes) {
      problems.push(`dossier cap: screenshots/${name} is ${num(size)} bytes (max ${num(maxBytes)})`);
    }
    if (!isImage(path)) {
      problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
    }
  }
}

function explainRefusals(dir: string, _caps: DossierCaps, err: Error): string {
  const problems: string[] = [];
  try {
    checkGame(join(dir, 'game'), problems);
    checkShots(join(dir, 'screenshots'), problems);
  } catch {
    // A file vanished mid-walk; buildDossier's own words below still stand.
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  const count = problems.length === 1 ? '1 reason' : `${problems.length} reasons`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${count}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
