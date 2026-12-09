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
  /** Spaced-repetition box (Leitner): 0 = new, up one per correct answer, back to 1 on a miss. */
  box?: number;
}

export type Mastery = "new" | "learning" | "familiar" | "mastered";

export const MASTERY_LABEL: Record<Mastery, string> = {
  new: "New",
  learning: "Learning",
  familiar: "Familiar",
  mastered: "Mastered",
};

/** Days until a word comes back, by box. A miss sends it back to box 1 (tomorrow). */
export const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 16, 35];
export const MAX_BOX = BOX_INTERVAL_DAYS.length - 1;

/** Box for records saved before boxes existed, estimated from their answer history. */
export function boxOf(w: Pick<StudiedWord, "box" | "correct" | "attempts">): number {
  if (typeof w.box === "number") return w.box;
  if (!w.attempts) return 0;
  const accuracy = w.correct / w.attempts;
  return Math.min(MAX_BOX, Math.max(1, accuracy >= 0.8 ? w.correct : Math.round(w.correct / 2)));
}

/** New: never practised. Learning: box 1-2. Familiar: box 3. Mastered: box 4+ (right four times in a row, spaced out). */
export function masteryOf(w: Pick<StudiedWord, "box" | "correct" | "attempts">): Mastery {
  const box = boxOf(w);
  if (!w.attempts && box === 0) return "new";
  if (box >= 4) return "mastered";
  if (box === 3) return "familiar";
  return "learning";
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
      ? {
          ...x,
          attempts: x.attempts + 1,
          correct: x.correct + (correct ? 1 : 0),
          lastPracticed: now.toISOString(),
          box: correct ? Math.min(MAX_BOX, boxOf(x) + 1) : 1,
        }
      : x,
  );
}

/** Words due for review: never practised, or past the interval of their box. Most overdue first. */
export function dueForReview(list: StudiedWord[], now = new Date()): StudiedWord[] {
  const day = 86_400_000;
  const dueAt = (x: StudiedWord) => (x.lastPracticed ? new Date(x.lastPracticed).getTime() + BOX_INTERVAL_DAYS[boxOf(x)] * day : 0);
  return list.filter((x) => dueAt(x) <= now.getTime()).sort((a, b) => dueAt(a) - dueAt(b));
}

export interface RootProgress {
  root: string;
  words: number;
  mastery: Mastery;
  lastStudied: string;
}

/** Roots the learner has met, with the weakest word's mastery as the root's level. */
export function rootProgress(list: StudiedWord[]): RootProgress[] {
  const order: Mastery[] = ["new", "learning", "familiar", "mastered"];
  const byRoot = new Map<string, RootProgress>();
  for (const w of list) {
    if (!w.root) continue;
    const m = masteryOf(w);
    const r = byRoot.get(w.root);
    if (!r) byRoot.set(w.root, { root: w.root, words: 1, mastery: m, lastStudied: w.lastStudied });
    else {
      r.words++;
      if (order.indexOf(m) < order.indexOf(r.mastery)) r.mastery = m;
      if (w.lastStudied > r.lastStudied) r.lastStudied = w.lastStudied;
    }
  }
  return [...byRoot.values()].sort((a, b) => b.lastStudied.localeCompare(a.lastStudied));
}
