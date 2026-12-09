// Root and grammar quizzes built only from Quranic Arabic Corpus data. No glosses, no AI.
import type { MorphWord, RootIndex } from "./morphology/types";
import { describeWord, spacedRoot } from "./morphology/describe";
import { stemOf } from "./morphology/parse";
import { shuffle, type Rng } from "./practice";

export interface QuizQuestion {
  id: string;
  kind: "which-root" | "part-of-speech" | "verb-form" | "same-family";
  /** The word(s) asked about, with their location. */
  words: { loc: string; arabic: string }[];
  prompt: string;
  options: string[];
  answer: number;
  /** Sourced explanation shown after answering. */
  explanation: string[];
  root: string | null;
}

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

export type WordLookup = (loc: string) => MorphWord | undefined;

function facts(word: MorphWord, loc: string): string[] {
  const d = describeWord(word);
  const lines = [`The Quranic Arabic Corpus analyses ${loc} as: ${d.stem.headline}${d.stem.details.length ? `; ${d.stem.details.join("; ")}` : ""}.`];
  if (word.root) lines.push(`Root ${spacedRoot(word.root)}${word.lemma ? `, dictionary form (lemma) ${word.lemma}` : ""}.`);
  for (const a of d.attached) lines.push(`Attached: ${a.ar} = ${a.label}.`);
  return lines;
}

export function buildQuiz(roots: RootIndex, lookup: WordLookup, rng: Rng, count = 6, pool = 60): QuizQuestion[] {
  const top = Object.values(roots).sort((a, b) => b.count - a.count).slice(0, pool);
  const pickLoc = (r: (typeof top)[number]) => {
    const all = Object.values(r.lemmas).flat();
    return all[Math.floor(rng() * all.length)];
  };
  const out: QuizQuestion[] = [];
  const kinds: QuizQuestion["kind"][] = ["which-root", "part-of-speech", "verb-form", "same-family"];
  let guard = 0;
  while (out.length < count && guard++ < count * 20) {
    const kind = kinds[out.length % kinds.length];
    const r = top[Math.floor(rng() * top.length)];
    const loc = pickLoc(r);
    const word = lookup(loc);
    if (!word || !word.root) continue;
    const stem = stemOf(word.segments);

    if (kind === "which-root") {
      const others = shuffle(top.filter((x) => x.root !== word.root), rng).slice(0, 2).map((x) => spacedRoot(x.root));
      const options = shuffle([spacedRoot(word.root), ...others], rng);
      out.push({
        id: `wr-${loc}`, kind, words: [{ loc, arabic: word.ar }], root: word.root,
        prompt: "Which root is this word built on?",
        options, answer: options.indexOf(spacedRoot(word.root)),
        explanation: facts(word, loc),
      });
    } else if (kind === "part-of-speech") {
      const labels: Record<string, string> = { N: "Noun", V: "Verb", P: "Particle" };
      const options = ["Noun", "Verb", "Particle"];
      out.push({
        id: `pos-${loc}`, kind, words: [{ loc, arabic: word.ar }], root: word.root,
        prompt: "Is the core of this word a noun, a verb or a particle?",
        options, answer: options.indexOf(labels[stem.cls]),
        explanation: facts(word, loc),
      });
    } else if (kind === "verb-form") {
      if (stem.cls !== "V" || !stem.verbForm || stem.verbForm > 10) continue;
      const wrong = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 10].filter((f) => f !== stem.verbForm), rng).slice(0, 2);
      const options = shuffle([stem.verbForm, ...wrong], rng).map((f) => `Form ${ROMAN[f]}`);
      out.push({
        id: `vf-${loc}`, kind, words: [{ loc, arabic: word.ar }], root: word.root,
        prompt: "Which verb form (wazn) is this verb?",
        options, answer: options.indexOf(`Form ${ROMAN[stem.verbForm]}`),
        explanation: facts(word, loc),
      });
    } else {
      const same = rng() < 0.5;
      const otherRoot = same ? r : top.filter((x) => x.root !== r.root)[Math.floor(rng() * (top.length - 1))];
      const loc2 = pickLoc(otherRoot);
      const word2 = lookup(loc2);
      if (!word2?.root || loc2 === loc) continue;
      const shares = word2.root === word.root;
      out.push({
        id: `sf-${loc}-${loc2}`, kind, root: word.root,
        words: [{ loc, arabic: word.ar }, { loc: loc2, arabic: word2.ar }],
        prompt: "Do these two words share a root?",
        options: ["Yes, same root", "No, different roots"], answer: shares ? 0 : 1,
        explanation: [
          `${loc}: root ${spacedRoot(word.root)}. ${loc2}: root ${spacedRoot(word2.root)}.`,
          shares
            ? "Same root letters. Their meanings can still differ: each word's meaning comes from its own form and context."
            : "Different root letters, even if the words look alike.",
        ],
      });
    }
  }
  return out;
}
