// Parses the Quranic Arabic Corpus morphology file (see data/source/README.md).
// Self-contained so that scripts/build-morphology.ts can import it with plain Node.
import type { MorphWord, RootIndex, Segment, SegmentClass, SurahMorphology } from "./types.ts";

export interface ParsedLine {
  s: number;
  v: number;
  w: number;
  seg: number;
  segment: Segment;
}

export function parseLine(line: string): ParsedLine | null {
  const trimmed = line.replace(/\r$/, "");
  if (!trimmed || trimmed.startsWith("#")) return null;
  const parts = trimmed.split("\t");
  if (parts.length < 4) return null;
  const [loc, ar, cls, featureStr] = parts;
  const [s, v, w, seg] = loc.split(":").map(Number);
  if (![s, v, w, seg].every(Number.isInteger)) return null;

  const tags: string[] = [];
  let root: string | undefined;
  let lemma: string | undefined;
  let verbForm: number | undefined;
  let mood: string | undefined;
  let role: Segment["role"] = "stem";

  for (const f of featureStr.split("|")) {
    if (!f) continue;
    const idx = f.indexOf(":");
    const key = idx === -1 ? f : f.slice(0, idx);
    const value = idx === -1 ? "" : f.slice(idx + 1);
    switch (key) {
      case "ROOT": root = value; break;
      case "LEM": lemma = value; break;
      case "VF": verbForm = Number(value); break;
      case "MOOD": mood = value; break;
      case "PREF": role = "prefix"; break;
      case "SUFF": role = "suffix"; break;
      default: tags.push(f);
    }
  }

  const segment: Segment = { ar, cls: cls as SegmentClass, tags, role };
  if (root) segment.root = root;
  if (lemma) segment.lemma = lemma;
  if (verbForm) segment.verbForm = verbForm;
  if (mood) segment.mood = mood;
  return { s, v, w, seg, segment };
}

/** The stem is the meaningful core of a word; prefixes and suffixes are attached particles/pronouns. */
export function stemOf(segments: Segment[]): Segment {
  return segments.find((x) => x.role === "stem") ?? segments[0];
}

export function buildIndexes(text: string): { surahs: Map<number, SurahMorphology>; roots: RootIndex } {
  const surahs = new Map<number, SurahMorphology>();
  let current: { key: string; word: MorphWord; s: number; v: number } | null = null;

  const flush = () => {
    if (!current) return;
    const { word, s, v } = current;
    const stem = stemOf(word.segments);
    if (stem.root) word.root = stem.root;
    if (stem.lemma) word.lemma = stem.lemma;
    let surah = surahs.get(s);
    if (!surah) surahs.set(s, (surah = {}));
    (surah[v] ??= []).push(word);
  };

  for (const line of text.split("\n")) {
    const p = parseLine(line);
    if (!p) continue;
    const key = `${p.s}:${p.v}:${p.w}`;
    if (!current || current.key !== key) {
      flush();
      current = { key, s: p.s, v: p.v, word: { w: p.w, ar: "", segments: [] } };
    }
    current.word.segments.push(p.segment);
    current.word.ar += p.segment.ar;
  }
  flush();

  const roots: RootIndex = {};
  for (const [s, surah] of [...surahs.entries()].sort((a, b) => a[0] - b[0])) {
    for (const v of Object.keys(surah).map(Number).sort((a, b) => a - b)) {
      for (const word of surah[v]) {
        if (!word.root) continue;
        const entry = (roots[word.root] ??= { root: word.root, count: 0, lemmas: {} });
        entry.count++;
        (entry.lemmas[word.lemma ?? "?"] ??= []).push(`${s}:${v}:${word.w}`);
      }
    }
  }
  return { surahs, roots };
}
