// Sprout Hollow — main.ts
// The entrypoint the grader runs: `node /bot/main.ts` (node22, no network).
// It copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier, exactly
// as the bounty rules ask. Deterministic: same repo, same bytes out.
// It refuses to hand in a broken entry: game/index.html must exist and
// screenshots/ must hold 3 or 4 images, or it exits non-zero before
// writing anything.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function fail(message: string): never {
  console.error("main.ts: " + message);
  process.exit(1);
}

function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    n += entry.isDirectory() ? countFiles(p) : 1;
  }
  return n;
}

function copyTree(name: string): void {
  const src = join(here, name);
  const dst = join(outDir, name);
  rmSync(dst, { recursive: true, force: true });
  cpSync(src, dst, { recursive: true });
}

function main(): void {
  const indexHtml = join(here, "game", "index.html");
  if (!existsSync(indexHtml) || !statSync(indexHtml).isFile()) {
    fail("game/index.html is missing — nothing playable to hand in.");
  }
  const shots = readdirSync(join(here, "screenshots")).filter(
    (f) => /\.(png|jpe?g)$/i.test(f) && !f.startsWith("."),
  );
  if (shots.length < 3 || shots.length > 4) {
    fail("screenshots/ must hold 3 or 4 images, found " + shots.length + ".");
  }
  mkdirSync(outDir, { recursive: true });
  copyTree("game");
  copyTree("screenshots");
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, "dossier.json"), dossier);
  console.log("Sprout Hollow handed in: " + countFiles(join(outDir, "game")) + " game files, "
    + shots.length + " screenshots, dossier.json (" + dossier.length + " bytes).");
}

main();
