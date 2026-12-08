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

if (existsSync(stamp) && statSync(stamp).mtimeMs > statSync(source).mtimeMs && !process.argv.includes("--force")) {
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
writeFileSync(stamp, new Date().toISOString());
console.log(`morphology: ${surahs.size} surahs, ${words} words, ${Object.keys(roots).length} roots`);
