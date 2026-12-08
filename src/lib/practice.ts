// Practice questions built only from sourced data (Quran Foundation glosses, QAC roots). No AI.
import type { StudyWord } from "./align";
import { glossKey, type GlossedOccurrence } from "./glossGroups";

export interface QWord {
  position: number;
  arabic: string;
}

interface Base {
  id: string;
  verseKey: string;
  words: QWord[];
}

/** Tap the Arabic word that the gloss belongs to. */
export interface FindWordQ extends Base {
  type: "find-word";
  gloss: string;
  answer: number;
}

/** Pick the gloss the source gives for the highlighted word. Distractors: same root, other verses. */
export interface MeaningHereQ extends Base {
  type: "meaning-here";
  target: number;
  options: { text: string; from: string | null }[];
  answer: number; // index into options
  distractorKind: "same-root" | "same-verse";
}

/** Tap the word built on the given root. */
export interface RootPickQ extends Base {
  type: "root-pick";
  root: string;
  answers: number[];
}

export type Question = FindWordQ | MeaningHereQ | RootPickQ;

export type Rng = () => number;

/** Small deterministic PRNG so tests (and a given day's set) are reproducible. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function isContentWord(w: StudyWord) {
  return !!w.gloss && !!w.morph?.root && w.alignment === "exact";
}

export interface BuildOptions {
  verseKey: string;
  words: StudyWord[];
  /** Contextual glosses of other occurrences, keyed by root. */
  rootGlosses: Record<string, GlossedOccurrence[]>;
  /** Restrict meaning/find questions to this word, if given. */
  focus?: number;
  rng: Rng;
  max?: number;
}

export function buildQuestions({ verseKey, words, rootGlosses, focus, rng, max = 4 }: BuildOptions): Question[] {
  const qWords = words.map((w) => ({ position: w.position, arabic: w.arabic }));
  const content = words.filter(isContentWord);
  const targets = focus ? content.filter((w) => w.position === focus) : shuffle(content, rng);
  const out: Question[] = [];

  for (const t of targets) {
    if (out.length >= max) break;
    const key = glossKey(t.gloss!);
    const loc = `${verseKey}:${t.position}`;
    const sameRoot = (rootGlosses[t.morph!.root!] ?? []).filter((o) => o.gloss && o.loc !== loc && glossKey(o.gloss) !== key);
    const uniqueSameRoot = [...new Map(sameRoot.map((o) => [glossKey(o.gloss!), o])).values()];
    let distractors: { text: string; from: string | null }[] = shuffle(uniqueSameRoot, rng)
      .slice(0, 2)
      .map((o) => ({ text: o.gloss!, from: o.loc.split(":").slice(0, 2).join(":") }));
    let kind: MeaningHereQ["distractorKind"] = "same-root";
    if (distractors.length < 2) {
      // Not enough same-root glosses: fall back to other words of this verse, and say so.
      kind = "same-verse";
      const others = words.filter((w) => w.position !== t.position && w.gloss && glossKey(w.gloss) !== key);
      const uniq = [...new Map(others.map((w) => [glossKey(w.gloss!), w])).values()];
      distractors = shuffle(uniq, rng)
        .slice(0, 2)
        .map((w) => ({ text: w.gloss!, from: null }));
    }
    if (distractors.length === 2) {
      const options = shuffle([{ text: t.gloss!, from: null }, ...distractors], rng);
      out.push({
        id: `mh-${loc}`,
        type: "meaning-here",
        verseKey,
        words: qWords,
        target: t.position,
        options,
        answer: options.findIndex((o) => o.text === t.gloss && o.from === null),
        distractorKind: kind,
      });
    }
    if (out.length < max && !focus) {
      out.push({ id: `fw-${loc}`, type: "find-word", verseKey, words: qWords, gloss: t.gloss!, answer: t.position });
    }
  }

  // Root question: works from Corpus data alone, so it is available even without glosses.
  const byRoot = new Map<string, number[]>();
  for (const w of words) if (w.morph?.root && w.alignment !== "none") byRoot.set(w.morph.root, [...(byRoot.get(w.morph.root) ?? []), w.position]);
  const rootChoices = [...byRoot.entries()].filter(([, ps]) => ps.length < words.length);
  const preferred = rootChoices.filter(([, ps]) => ps.length > 1);
  const pool = focus ? rootChoices.filter(([, ps]) => ps.includes(focus)) : preferred.length ? preferred : rootChoices;
  if (pool.length && out.length < max + 1) {
    const [root, answers] = pool[Math.floor(rng() * pool.length)];
    out.push({ id: `rp-${verseKey}-${root}`, type: "root-pick", verseKey, words: qWords, root, answers });
  }
  return out.slice(0, max);
}

export function isCorrect(q: Question, choice: number): boolean {
  switch (q.type) {
    case "find-word":
      return choice === q.answer;
    case "meaning-here":
      return choice === q.answer;
    case "root-pick":
      return q.answers.includes(choice);
  }
}
