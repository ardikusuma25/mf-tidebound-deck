// TIDEBOUND — The Lantern Archipelago: hand-in program.
//
// Copies the playable game and its screenshots into the output directory
// (MAKEFUN_OUTPUT_DIR, or /output by default), then writes dossier.json
// built from that exact tree with the contest kit's buildDossier, under
// the caps the bounty gate declares.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });

// The game: static files a desktop browser loads fully offline, starting
// at game/index.html. The screenshots: four staged renders, cover first.
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`TIDEBOUND hand-in written to ${outputDir} (dossier.json ${dossier.length} bytes)`);
