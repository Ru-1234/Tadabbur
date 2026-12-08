import { describe, expect, it } from "vitest";
import { buildQuestions, isCorrect, seededRng, type MeaningHereQ } from "./practice";
import type { StudyWord } from "./align";

const morph = (root: string | null) => ({
  root,
  lemma: null,
  grammar: { headline: "Noun", details: [], raw: "N" },
  attached: [],
  corpusArabic: "",
});

// Synthetic glosses; real Quran Foundation content is not stored in the repository.
const words: StudyWord[] = [
  { position: 1, arabic: "A", gloss: "g-one", transliteration: null, alignment: "exact", morph: morph("r1") },
  { position: 2, arabic: "B", gloss: "g-two", transliteration: null, alignment: "exact", morph: morph(null) },
  { position: 3, arabic: "C", gloss: "g-three", transliteration: null, alignment: "exact", morph: morph("r2") },
  { position: 4, arabic: "D", gloss: "g-four", transliteration: null, alignment: "exact", morph: morph("r1") },
];

const rootGlosses = {
  r1: [
    { loc: "3:200:5", arabic: "x", lemma: "L", gloss: "other-a" },
    { loc: "3:17:1", arabic: "y", lemma: "L", gloss: "other-b" },
    { loc: "1:1:1", arabic: "A", lemma: "L", gloss: "g-one" },
  ],
};

describe("buildQuestions", () => {
  it("uses same-root glosses from other verses as distractors", () => {
    const qs = buildQuestions({ verseKey: "1:1", words, rootGlosses, focus: 1, rng: seededRng(1) });
    const mh = qs.find((q) => q.type === "meaning-here") as MeaningHereQ;
    expect(mh.distractorKind).toBe("same-root");
    expect(mh.options.map((o) => o.text).sort()).toEqual(["g-one", "other-a", "other-b"]);
    expect(mh.options[mh.answer].text).toBe("g-one");
    expect(mh.options.filter((o) => o.from).map((o) => o.from).sort()).toEqual(["3:17", "3:200"]);
  });

  it("falls back to same-verse glosses and labels it", () => {
    const qs = buildQuestions({ verseKey: "1:1", words, rootGlosses: {}, focus: 3, rng: seededRng(2) });
    const mh = qs.find((q) => q.type === "meaning-here") as MeaningHereQ;
    expect(mh.distractorKind).toBe("same-verse");
    expect(mh.options).toHaveLength(3);
  });

  it("asks for the root shared by two words, and accepts either", () => {
    const qs = buildQuestions({ verseKey: "1:1", words, rootGlosses, rng: seededRng(3), max: 10 });
    const rp = qs.find((q) => q.type === "root-pick");
    expect(rp).toMatchObject({ root: "r1", answers: [1, 4] });
    expect(isCorrect(rp!, 4)).toBe(true);
    expect(isCorrect(rp!, 3)).toBe(false);
  });

  it("never builds gloss questions without glosses", () => {
    const noGloss = words.map((w) => ({ ...w, gloss: null }));
    const qs = buildQuestions({ verseKey: "1:1", words: noGloss, rootGlosses, rng: seededRng(4) });
    expect(qs.every((q) => q.type === "root-pick")).toBe(true);
  });

  it("is deterministic for a seed", () => {
    const a = buildQuestions({ verseKey: "1:1", words, rootGlosses, rng: seededRng(9) });
    const b = buildQuestions({ verseKey: "1:1", words, rootGlosses, rng: seededRng(9) });
    expect(a).toEqual(b);
  });
});
