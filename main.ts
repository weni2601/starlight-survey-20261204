// STARLIGHT SURVEY — hand-in program for the make.fun space
// exploration bounty. Copies game/ and screenshots/ into the output
// directory and writes /output/dossier.json with buildDossier from
// the kit's vendor library. Node 22 standard library only; it never
// deletes anything (the grader mounts /output, so removing it fails
// the run). Deterministic: same inputs, same bytes, every run.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Pre-flight: the hand-in is worthless without the game and its shots —
// fail loudly instead of writing an empty dossier.
if (!existsSync(join(root, 'game', 'index.html'))) {
  console.error('missing game/index.html — nothing to hand in');
  process.exit(1);
}
const shots = readdirSync(join(root, 'screenshots')).filter((f) =>
  /\.(png|jpe?g)$/i.test(f)
);
if (shots.length === 0) {
  console.error('no screenshots — the judge sees the game through them');
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  })
);
