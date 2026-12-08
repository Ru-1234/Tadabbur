// The list of words a user has studied. Pure functions so they can be unit-tested.

export interface StudiedWord {
  /** "surah:verse:word" */
  loc: string;
  arabic: string;
  /** Contextual gloss at the time of study (Quran Foundation word-by-word). */
  gloss: string | null;
  root: string | null;
  lemma: string | null;
  firstStudied: string;
  lastStudied: string;
  /** Practice history: correct / attempts, and when it was last practised. */
  correct: number;
  attempts: number;
  lastPracticed?: string;
}

export const STUDIED_KEY = "studied-words";

export function recordStudy(list: StudiedWord[], w: Omit<StudiedWord, "firstStudied" | "lastStudied" | "correct" | "attempts">, now = new Date()): StudiedWord[] {
  const iso = now.toISOString();
  const existing = list.find((x) => x.loc === w.loc);
  if (existing) {
    return list.map((x) => (x.loc === w.loc ? { ...x, ...w, gloss: w.gloss ?? x.gloss, lastStudied: iso } : x));
  }
  return [...list, { ...w, firstStudied: iso, lastStudied: iso, correct: 0, attempts: 0 }];
}

export function recordAnswer(list: StudiedWord[], loc: string, correct: boolean, now = new Date()): StudiedWord[] {
  return list.map((x) =>
    x.loc === loc
      ? { ...x, attempts: x.attempts + 1, correct: x.correct + (correct ? 1 : 0), lastPracticed: now.toISOString() }
      : x,
  );
}

/** Words due for review: never practised, or not practised for an interval that grows with accuracy. */
export function dueForReview(list: StudiedWord[], now = new Date()): StudiedWord[] {
  const day = 86_400_000;
  return list
    .filter((x) => {
      if (!x.lastPracticed) return true;
      const accuracy = x.attempts ? x.correct / x.attempts : 0;
      const intervalDays = accuracy >= 0.8 && x.correct >= 3 ? 4 : accuracy >= 0.5 ? 2 : 1;
      return now.getTime() - new Date(x.lastPracticed).getTime() >= intervalDays * day;
    })
    .sort((a, b) => (a.lastPracticed ?? "").localeCompare(b.lastPracticed ?? ""));
}
