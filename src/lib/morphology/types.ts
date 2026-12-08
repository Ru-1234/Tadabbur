/** Part-of-speech class used by the Quranic Arabic Corpus: noun, verb or particle. */
export type SegmentClass = "N" | "V" | "P";

export interface Segment {
  /** Arabic form of the segment, with diacritics. */
  ar: string;
  cls: SegmentClass;
  /** Raw QAC feature tags, e.g. ["PN", "GEN"] or ["IMPF", "3MS"]. */
  tags: string[];
  role: "prefix" | "stem" | "suffix";
  root?: string;
  lemma?: string;
  verbForm?: number;
  mood?: string;
}

export interface MorphWord {
  /** 1-based word position in the verse (matches Quran Foundation word position). */
  w: number;
  /** Arabic word, segments joined. */
  ar: string;
  segments: Segment[];
  /** Root letters without spaces, e.g. "صبر". Absent for particles and some proper nouns. */
  root?: string;
  lemma?: string;
}

/** Morphology for one surah: verse number -> words. */
export type SurahMorphology = Record<number, MorphWord[]>;

export interface RootEntry {
  root: string;
  count: number;
  /** lemma -> word locations "s:v:w" in Quran order */
  lemmas: Record<string, string[]>;
}

export type RootIndex = Record<string, RootEntry>;
