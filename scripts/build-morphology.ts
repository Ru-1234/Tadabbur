// Builds generated/morphology/<surah>.json and generated/roots.json from the QAC source file.
// Run with: node scripts/build-morphology.ts   (Node >= 22.18 strips TypeScript types natively)
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildIndexes } from "../src/lib/morphology/parse.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "data/source/quran-morphology.txt");
const outDir = join(root, "generated");
const stamp = join(outDir, ".stamp");

// Skip only when every output exists and the stamp is newer than the source
// data and the code that builds it. A missing file (e.g. stats.json added in a
// later version) or an edited script always triggers a rebuild.
const inputs = [source, fileURLToPath(import.meta.url), join(root, "src", "lib", "morphology", "parse.ts")];
const outputs = [stamp, "roots.json", "verse-counts.json", "stats.json", join("morphology", "1.json"), join("morphology", "114.json")]
  .map((f) => (f === stamp ? f : join(outDir, f)));
const upToDate =
  outputs.every((f) => existsSync(f)) &&
  inputs.every((f) => !existsSync(f) || statSync(stamp).mtimeMs > statSync(f).mtimeMs);
if (upToDate && !process.argv.includes("--force")) {
  console.log("morphology: up to date");
  process.exit(0);
}

const { surahs, roots } = buildIndexes(readFileSync(source, "utf8"));
mkdirSync(join(outDir, "morphology"), { recursive: true });
let words = 0;
const verseCounts: number[] = [];
for (const [s, surah] of surahs) {
  writeFileSync(join(outDir, "morphology", `${s}.json`), JSON.stringify(surah));
  const verses = Object.keys(surah).map(Number);
  verseCounts[s - 1] = Math.max(...verses);
  for (const v of verses) words += surah[v].length;
}
writeFileSync(join(outDir, "roots.json"), JSON.stringify(roots));
writeFileSync(join(outDir, "verse-counts.json"), JSON.stringify(verseCounts));
const rootedWords = Object.values(roots).reduce((n, r) => n + r.count, 0);
const segments = readFileSync(source, "utf8").split("\n").filter((l) => /^\d/.test(l)).length;
writeFileSync(join(outDir, "stats.json"), JSON.stringify({ words, segments, rootedWords, roots: Object.keys(roots).length }));
writeFileSync(stamp, new Date().toISOString());
console.log(`morphology: ${surahs.size} surahs, ${words} words, ${Object.keys(roots).length} roots`);
