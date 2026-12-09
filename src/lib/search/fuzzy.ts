// Forgiving root lookup for the search box. Turns everyday spellings ("ilm", "'ilm", "sabr", "rahma",
// "rahman") or an Arabic word ("العلماء") into Corpus roots, by matching the typed letters against each
// root and each dictionary form (lemma) in the Corpus. No AI: a small edit-distance over letters.
import type { RootIndex } from "../morphology/types";
import { skeleton } from "../text/arabic";

type Token = { kind: "c"; v: string; extra: number } | { kind: "vowel" } | { kind: "glottal" };

interface Unit {
  letter: string;
  opts: Set<string>;
  vowel: boolean;
  glottal: boolean;
  /** Cost of leaving this letter unmatched; Infinity = must be matched. */
  skip: number;
}

// Latin spellings people use for each Arabic letter. Digraphs are folded first: kh→x gh→G sh→S th→V dh→D.
const LATIN: Record<string, string[]> = {
  ب: ["b"], ت: ["t"], ث: ["V", "t", "s"], ج: ["j", "g"], ح: ["h"], خ: ["x", "k", "h"], د: ["d"], ذ: ["D", "z", "d", "V"],
  ر: ["r"], ز: ["z"], س: ["s"], ش: ["S"], ص: ["s"], ض: ["d", "D", "z"], ط: ["t"], ظ: ["z", "D"], غ: ["G", "g"],
  ف: ["f"], ق: ["q", "k"], ك: ["k", "c"], ل: ["l"], م: ["m"], ن: ["n"], ه: ["h"], و: ["w", "v"], ي: ["y"], ة: ["h", "t"],
};
const GLOTTAL = new Set(["ء", "أ", "إ", "آ", "ؤ", "ئ", "ا", "ٱ", "ى", "ع"]);
const HAMZA = new Set(["ء", "أ", "إ", "آ", "ؤ", "ئ", "ا", "ٱ", "ى"]);

function units(letters: string, isLemma: boolean): Unit[] {
  return [...letters].map((letter) => {
    const hamza = HAMZA.has(letter);
    const opts = new Set([...(LATIN[letter] ?? []), hamza ? "ء" : letter]);
    const weak = letter === "و" || letter === "ي";
    return {
      letter: hamza ? "ء" : letter,
      opts,
      vowel: GLOTTAL.has(letter) || weak || letter === "ة",
      glottal: GLOTTAL.has(letter),
      // Hamza, ain, alef and ta marbuta are often not written in English; long vowels inside a lemma neither.
      skip: GLOTTAL.has(letter) || letter === "ة" ? 0 : weak ? (isLemma ? 0.5 : 1) : Infinity,
    };
  });
}

/** Splits typed text into consonant, vowel and glottal tokens. */
export function tokenize(input: string): Token[] {
  const text = input.trim();
  if (/[؀-ۿ]/.test(text)) {
    let ar = skeleton(text).replace(/[^ء-يٱ]/g, "");
    if (ar.length > 4 && ar.startsWith("ال")) ar = ar.slice(2);
    return [...ar].map((c): Token => {
      if (HAMZA.has(c)) return { kind: "glottal" };
      if (c === "ة") return { kind: "vowel" };
      return { kind: "c", v: c, extra: c === "و" || c === "ي" ? 0.5 : 2 };
    });
  }
  let s = text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ʿʾ‘’`´]/g, "'")
    .toLowerCase()
    .replace(/[^a-z']/g, "");
  s = s.replace(/kh/g, "x").replace(/gh/g, "G").replace(/sh/g, "S").replace(/th/g, "V").replace(/dh/g, "D");
  const out: Token[] = [];
  for (const c of s) {
    const prev = out[out.length - 1];
    if ("aeiou".includes(c)) out.push({ kind: "vowel" });
    else if (c === "'") out.push({ kind: "glottal" });
    else if (prev?.kind === "c" && prev.v === c) continue; // "rabb" = "rab"; doubled roots are handled below
    else out.push({ kind: "c", v: c, extra: 2 });
  }
  return out;
}

/** Lowest cost of reading `tokens` as the letters in `us`. 0 = every typed consonant is one of its letters. */
export function matchCost(tokens: Token[], us: Unit[]): number {
  const n = us.length;
  const m = tokens.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(Infinity));
  dp[0][0] = 0;
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const c = dp[i][j];
      if (c === Infinity) continue;
      const t = tokens[j];
      if (t) {
        // A typed vowel or apostrophe can stand for nothing; an extra consonant costs.
        const free = t.kind === "c" ? t.extra : 0;
        if (c + free < dp[i][j + 1]) dp[i][j + 1] = c + free;
      }
      const u = us[i];
      if (!u) continue;
      if (c + u.skip < dp[i + 1][j]) dp[i + 1][j] = c + u.skip;
      // A doubled root letter (ر ب ب) can be typed once ("rab").
      if (i > 0 && us[i - 1].letter === u.letter && c < dp[i + 1][j]) dp[i + 1][j] = c;
      if (t && ((t.kind === "c" && u.opts.has(t.v)) || (t.kind === "vowel" && u.vowel) || (t.kind === "glottal" && u.glottal))) {
        if (c < dp[i + 1][j + 1]) dp[i + 1][j + 1] = c;
      }
    }
  }
  return dp[n][m];
}

// Common attached letters on a typed Arabic word: و ف ب ل ك in front, plural and pronoun endings behind.
const AR_PREFIX = /^(و|ف|ب|ل|ك|وال|فال|بال|لل|ال)(?=...)/;
const AR_SUFFIX = /(ون|ين|ات|ان|ة|ه|ها|هم|هن|كم|نا|ي|وا)$/;

/** The typed text, plus versions with likely prefixes and endings removed. */
export function inputVariants(input: string): string[] {
  if (!/[\u0600-\u06FF]/.test(input)) {
    // Latin: also try without "al-" and without English-style plural endings ("muslimeen", "mu'minun").
    const base = input.trim().replace(/^(al|el|ar|as|ad|an|at|az|ash)[-\s]/i, "");
    const out = new Set([input, base, base.replace(/(een|iin|oon|uun|aat)$/i, "")]);
    return [...out].filter((w) => w.length >= 2);
  }
  const base = skeleton(input).replace(/[^\u0621-\u064A\u0671]/g, "");
  const out = new Set([base]);
  const noPrefix = base.replace(AR_PREFIX, "");
  for (const w of [base, noPrefix]) {
    out.add(w);
    if (w.length > 3) out.add(w.replace(AR_SUFFIX, ""));
  }
  return [...out].filter((w) => w.length >= 2);
}

export interface RootMatch {
  root: string;
  cost: number;
  count: number;
  /** The dictionary form that matched, when the match came from a lemma rather than the root letters. */
  via: string | null;
}

const MAX_COST = 2;

/** Roots the typed text could mean, best first: cheapest match, then the most frequent root. */
export function fuzzyRoots(input: string, index: RootIndex, limit = 10): RootMatch[] {
  const variants = inputVariants(input).map(tokenize);
  const consonants = Math.max(0, ...variants.map((v) => v.filter((t) => t.kind === "c").length));
  if (consonants < 2 || variants[0].length > 24) return [];
  // Short input leaves little room for error: "xyz" should not "almost" match a root.
  const maxCost = consonants >= 4 ? MAX_COST : 1;
  const cost = (us: Unit[]) => Math.min(...variants.map((t) => matchCost(t, us)));
  const best = new Map<string, RootMatch>();
  const consider = (root: string, cost: number, via: string | null) => {
    if (cost > maxCost) return;
    const prev = best.get(root);
    if (!prev || cost < prev.cost) best.set(root, { root, cost, count: index[root].count, via });
  };
  for (const entry of Object.values(index)) {
    consider(entry.root, cost(units(entry.root, false)), null);
    for (const lemma of Object.keys(entry.lemmas)) {
      const letters = skeleton(lemma).replace(/[^ء-يٱ]/g, "").replace(/^ال(?=..)/, "");
      if (letters) consider(entry.root, cost(units(letters, true)), lemma);
    }
  }
  return [...best.values()].sort((a, b) => a.cost - b.cost || b.count - a.count).slice(0, limit);
}
