// Search the Quranic Arabic Corpus morphology by root, verb form and word type. No AI, no network:
// every result is a word location in the bundled Corpus data.
import type { MorphWord, RootIndex, Segment, SurahMorphology } from "../morphology/types";
import { stemOf } from "../morphology/parse";

export const KINDS = {
  any: "Any word",
  verb: "Any verb",
  perfect: "Verb, perfect (completed action)",
  imperfect: "Verb, imperfect (ongoing action)",
  imperative: "Verb, imperative (a command)",
  "active-participle": "Active participle (the one who does)",
  "passive-participle": "Passive participle (the one to whom it is done)",
  "verbal-noun": "Verbal noun (the action itself)",
  noun: "Any noun",
  adjective: "Adjective",
  "proper-noun": "Proper noun (a name)",
} as const;
export type Kind = keyof typeof KINDS;

export const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export interface MorphQuery {
  /** Roots to match (already resolved against the index). Empty = any root. */
  roots: string[];
  form: number | null;
  kind: Kind;
  surah: number | null;
}

export function kindMatches(stem: Segment, kind: Kind): boolean {
  const t = stem.tags;
  switch (kind) {
    case "any": return true;
    case "verb": return stem.cls === "V";
    case "perfect": return stem.cls === "V" && t.includes("PERF");
    case "imperfect": return stem.cls === "V" && t.includes("IMPF");
    case "imperative": return stem.cls === "V" && t.includes("IMPV");
    case "active-participle": return t.includes("ACT_PCPL");
    case "passive-participle": return t.includes("PASS_PCPL");
    case "verbal-noun": return t.includes("VN");
    case "noun": return stem.cls === "N";
    case "adjective": return t.includes("ADJ");
    case "proper-noun": return t.includes("PN");
  }
}

export function wordMatches(word: MorphWord, q: MorphQuery): boolean {
  const stem = stemOf(word.segments);
  if (q.roots.length && (!word.root || !q.roots.includes(word.root))) return false;
  if (q.form && stem.verbForm !== q.form) return false;
  return kindMatches(stem, q.kind);
}

/** Letters only, with every hamza seat and alef treated alike, so "امن", "أمن" and "ء م ن" meet. */
export function rootKey(input: string): string {
  return input
    .normalize("NFC")
    .replace(/[ً-ٰٟـ\s\-_,.،]/g, "")
    .replace(/[أإآءؤئاٱ]/g, "ا")
    .replace(/ى/g, "ي");
}

const BW: Record<string, string> = {
  "'": "ء", "|": "آ", ">": "أ", "&": "ؤ", "<": "إ", "}": "ئ", A: "ا", b: "ب", p: "ة", t: "ت", v: "ث", j: "ج", H: "ح",
  x: "خ", d: "د", "*": "ذ", r: "ر", z: "ز", s: "س", $: "ش", S: "ص", D: "ض", T: "ط", Z: "ظ", E: "ع", g: "غ", f: "ف",
  q: "ق", k: "ك", l: "ل", m: "م", n: "ن", h: "ه", w: "و", Y: "ى", y: "ي",
};

/** Resolves typed root letters (Arabic, or Buckwalter like "Sbr") to roots that exist in the Corpus. */
export function resolveRoot(input: string, index: RootIndex): string[] {
  let text = input.trim();
  if (!text) return [];
  if (/^[A-Za-z'|>&<}*$\s-]+$/.test(text)) {
    // Buckwalter only if every letter is a Buckwalter letter: "Sbr" yes, "hell" no (e is not one), so an
    // English word is never silently read as a root.
    const letters = [...text.replace(/[\s-]/g, "")];
    if (!letters.every((c) => c in BW)) return [];
    text = letters.map((c) => BW[c]).join("");
  }
  if (index[text.replace(/\s/g, "")]) return [text.replace(/\s/g, "")];
  const key = rootKey(text);
  if (key.length < 2) return [];
  return Object.keys(index).filter((r) => rootKey(r) === key);
}

export interface Hit {
  loc: string;
  ar: string;
}

export interface LemmaGroup {
  lemma: string;
  root: string | null;
  form: number | null;
  label: string;
  count: number;
  hits: Hit[];
}

export interface SearchResult {
  total: number;
  verses: number;
  groups: LemmaGroup[];
}

/** Scans the given surahs in Quran order and groups matching words by dictionary form. */
export function searchMorphology(surahs: Iterable<[number, SurahMorphology]>, q: MorphQuery, perGroup = 40): SearchResult {
  const groups = new Map<string, LemmaGroup>();
  const verses = new Set<string>();
  let total = 0;
  for (const [s, surah] of surahs) {
    if (q.surah && s !== q.surah) continue;
    for (const [v, words] of Object.entries(surah)) {
      for (const word of words) {
        if (!wordMatches(word, q)) continue;
        total++;
        verses.add(`${s}:${v}`);
        const stem = stemOf(word.segments);
        const key = `${word.lemma ?? word.ar}|${stem.verbForm ?? ""}`;
        let g = groups.get(key);
        if (!g) {
          // Verbs of one lemma mix tenses, so they are labelled "Verb"; nouns get their type (participle, verbal noun...).
          const kind = (Object.keys(KINDS) as Kind[]).find((k) => !["any", "verb", "noun"].includes(k) && kindMatches(stem, k));
          g = {
            lemma: word.lemma ?? word.ar,
            root: word.root ?? null,
            form: stem.verbForm ?? null,
            label: stem.cls === "V" ? "Verb" : kind ? KINDS[kind] : stem.cls === "N" ? "Noun" : "Particle",
            count: 0,
            hits: [],
          };
          groups.set(key, g);
        }
        g.count++;
        if (g.hits.length < perGroup) g.hits.push({ loc: `${s}:${v}:${word.w}`, ar: word.ar });
      }
    }
  }
  return { total, verses: verses.size, groups: [...groups.values()].sort((a, b) => b.count - a.count) };
}
