// Ashfall Banner entry program (Node 22+): validates the entry against the
// competition caps, copies game/ + screenshots/ to the output directory and
// writes dossier.json via the kit's vendored buildDossier, byte for byte.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps from this competition's kit manifest (dossier + screenshot limits).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function entryProblems(): string[] {
  const problems: string[] = [];
  for (const rel of ['game/index.html', 'game/src/main.js', 'game/src/engine.js', 'game/src/data.js', 'game/src/render.js']) {
    if (!existsSync(join(root, rel))) problems.push(`${rel} is missing`);
  }
  const shotsDir = join(root, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort() : [];
  if (shots.length < 3 || shots.length > 4) {
    problems.push(`screenshots/ holds ${shots.length} files; the gate needs 3 or 4`);
  }
  for (const name of shots) {
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes, over the 262144 cap`);
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.(jpg|jpeg|png)$/.test(name)) {
      problems.push(`screenshots/${name} has a name the gate rejects`);
    }
  }
  return problems;
}

const problems = entryProblems();
if (problems.length > 0) {
  console.error('Ashfall Banner cannot be handed in yet:');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`Ashfall Banner dossier OK: ${dossier.byteLength} bytes; ` +
    `game/ + screenshots/ copied to ${outDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused by the kit library: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
