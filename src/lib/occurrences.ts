// Other places a word's dictionary form (lemma) appears, with a few words of context on each side.
// All from the bundled Quranic Arabic Corpus data; no network.
import type { MorphWord, RootIndex, SurahMorphology } from "./morphology/types";

export interface Occurrence {
  loc: string;
  before: string;
  word: string;
  after: string;
}

export interface OccurrenceResult {
  lemma: string | null;
  root: string | null;
  /** All occurrences of the lemma, including this one. */
  lemmaCount: number;
  rootCount: number;
  rootForms: number;
  items: Occurrence[];
}

/** Picks a spread of occurrences across the Quran rather than the first few of one surah. */
export function spread<T>(items: T[], n: number): T[] {
  if (items.length <= n) return items;
  const step = items.length / n;
  return Array.from({ length: n }, (_, i) => items[Math.floor(i * step)]);
}

export function context(words: MorphWord[], w: number, span = 2): Omit<Occurrence, "loc"> | null {
  const i = words.findIndex((x) => x.w === w);
  if (i < 0) return null;
  return {
    before: words.slice(Math.max(0, i - span), i).map((x) => x.ar).join(" "),
    word: words[i].ar,
    after: words.slice(i + 1, i + 1 + span).map((x) => x.ar).join(" "),
  };
}

export async function findOccurrences(
  loc: string,
  word: MorphWord,
  index: RootIndex,
  loadSurah: (s: number) => Promise<SurahMorphology>,
  n = 6,
): Promise<OccurrenceResult> {
  const entry = word.root ? index[word.root] : undefined;
  const locs = entry && word.lemma ? entry.lemmas[word.lemma] ?? [] : [];
  const others = spread(locs.filter((l) => l !== loc), n);
  const items: Occurrence[] = [];
  for (const l of others) {
    const [s, v, w] = l.split(":").map(Number);
    const c = context((await loadSurah(s))[v] ?? [], w);
    if (c) items.push({ loc: l, ...c });
  }
  return {
    lemma: word.lemma ?? null,
    root: word.root ?? null,
    lemmaCount: locs.length,
    rootCount: entry?.count ?? 0,
    rootForms: entry ? Object.keys(entry.lemmas).length : 0,
    items,
  };
}
