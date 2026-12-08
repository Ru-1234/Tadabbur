// Groups a root's occurrences by their contextual gloss. Pure, so it can be unit-tested.

export interface GlossedOccurrence {
  loc: string; // "s:v:w"
  arabic: string;
  lemma: string;
  gloss: string | null;
}

export interface GlossGroup {
  gloss: string;
  occurrences: GlossedOccurrence[];
}

/** Light normalisation so "(the) patient" and "the patient" group together; the displayed gloss keeps the first spelling. */
export function glossKey(gloss: string): string {
  return gloss
    .toLowerCase()
    .replace(/[()[\]"“”'’.,;:!?]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function groupByGloss(items: GlossedOccurrence[]): GlossGroup[] {
  const groups = new Map<string, GlossGroup>();
  for (const it of items) {
    if (!it.gloss) continue;
    const k = glossKey(it.gloss);
    if (!k) continue;
    const g = groups.get(k) ?? { gloss: it.gloss, occurrences: [] };
    g.occurrences.push(it);
    groups.set(k, g);
  }
  return [...groups.values()].sort((a, b) => b.occurrences.length - a.occurrences.length);
}

/** Picks up to `limit` locations, taking turns between lemmas so every word form is represented. */
export function sampleAcrossLemmas(lemmas: Record<string, string[]>, limit: number, mustInclude?: string): string[] {
  const queues = Object.values(lemmas).map((locs) => [...locs]);
  const picked: string[] = mustInclude ? [mustInclude] : [];
  while (picked.length < limit && queues.some((q) => q.length)) {
    for (const q of queues) {
      const next = q.shift();
      if (next && !picked.includes(next)) picked.push(next);
      if (picked.length >= limit) break;
    }
  }
  return picked;
}
