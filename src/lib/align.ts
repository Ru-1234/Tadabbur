import type { VerseText } from "./qf/types";
import type { MorphWord } from "./morphology/types";
import { describeWord, type Description } from "./morphology/describe";
import { sameSkeleton } from "./text/arabic";

export type Alignment = "exact" | "uncertain" | "none";

export interface StudyWord {
  position: number;
  arabic: string;
  gloss: string | null;
  transliteration: string | null;
  alignment: Alignment;
  morph: null | {
    root: string | null;
    lemma: string | null;
    grammar: Description;
    attached: { ar: string; label: string }[];
    corpusArabic: string;
  };
}

/**
 * Joins Quran Foundation words to Quranic Arabic Corpus words by position.
 * If the word counts differ, nothing is joined: showing the wrong root is worse than showing none.
 * If counts match but a word's letters differ, the morphology is shown with an "uncertain" warning.
 */
export function alignVerse(text: VerseText, morph: MorphWord[]): StudyWord[] {
  const countsMatch = text.words.length === morph.length;
  return text.words.map((w, i) => {
    const m = countsMatch ? morph.find((x) => x.w === w.position) ?? morph[i] : undefined;
    if (!m) return { ...w, alignment: "none", morph: null };
    const d = describeWord(m);
    return {
      ...w,
      alignment: sameSkeleton(w.arabic, m.ar) ? "exact" : "uncertain",
      morph: { root: m.root ?? null, lemma: m.lemma ?? null, grammar: d.stem, attached: d.attached, corpusArabic: m.ar },
    };
  });
}
