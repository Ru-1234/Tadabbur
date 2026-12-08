import "server-only";
import { getRootIndex, getWordMorphology } from "./morphology/store";
import { describeWord } from "./morphology/describe";
import { getVerse } from "./quran";
import { getDataMode } from "./qf/config";
import { sampleAcrossLemmas, type GlossedOccurrence } from "./glossGroups";

export interface RootLemma {
  lemma: string;
  count: number;
  headline: string;
  occurrences: { loc: string; arabic: string }[];
}

export async function getRootLemmas(root: string): Promise<RootLemma[] | null> {
  const entry = (await getRootIndex())[root];
  if (!entry) return null;
  const lemmas = await Promise.all(
    Object.entries(entry.lemmas).map(async ([lemma, locs]) => {
      const occurrences = await Promise.all(
        locs.map(async (loc) => {
          const [s, v, w] = loc.split(":").map(Number);
          return { loc, arabic: (await getWordMorphology(s, v, w))?.ar ?? "" };
        }),
      );
      const [s, v, w] = locs[0].split(":").map(Number);
      const first = await getWordMorphology(s, v, w);
      return { lemma, count: locs.length, headline: first ? describeWord(first).stem.headline : "", occurrences };
    }),
  );
  return lemmas.sort((a, b) => b.count - a.count);
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    }),
  );
  return out;
}

/**
 * Contextual glosses for a sample of a root's occurrences, fetched from the Quran Foundation API.
 * Returns null when glosses are unavailable (mock mode or no credentials).
 */
export async function getRootGlosses(root: string, limit = 24, include?: string): Promise<{ items: GlossedOccurrence[]; total: number } | null> {
  if (getDataMode().kind !== "live") return null;
  const entry = (await getRootIndex())[root];
  if (!entry) return null;
  const lemmaOf = new Map<string, string>();
  for (const [lemma, locs] of Object.entries(entry.lemmas)) for (const l of locs) lemmaOf.set(l, lemma);
  const locs = sampleAcrossLemmas(entry.lemmas, limit, include && lemmaOf.has(include) ? include : undefined);
  const items = await mapLimit(locs, 6, async (loc) => {
    const [s, v, w] = loc.split(":").map(Number);
    const res = await getVerse(s, v);
    const word = res.ok ? res.verse.words.find((x) => x.position === w) : undefined;
    const morph = await getWordMorphology(s, v, w);
    return { loc, arabic: word?.arabic ?? morph?.ar ?? "", lemma: lemmaOf.get(loc) ?? "", gloss: word?.gloss ?? null };
  });
  return { items, total: entry.count };
}
