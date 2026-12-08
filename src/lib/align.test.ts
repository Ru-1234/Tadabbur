import { describe, expect, it } from "vitest";
import { alignVerse } from "./align";
import type { VerseText } from "./qf/types";
import type { MorphWord } from "./morphology/types";

const morph: MorphWord[] = [
  { w: 1, ar: "بِسْمِ", root: "سمو", lemma: "اسْم", segments: [{ ar: "بِسْمِ", cls: "N", tags: ["GEN"], role: "stem", root: "سمو" }] },
  { w: 2, ar: "ٱللَّهِ", root: "أله", lemma: "اللَّه", segments: [{ ar: "ٱللَّهِ", cls: "N", tags: ["PN", "GEN"], role: "stem" }] },
];

const verse = (words: string[]): VerseText => ({
  key: "1:1",
  surah: 1,
  verse: 1,
  arabic: words.join(" "),
  translation: null,
  words: words.map((arabic, i) => ({ position: i + 1, arabic, gloss: null, transliteration: null })),
  origin: "mock",
});

describe("alignVerse", () => {
  it("joins words whose letters match", () => {
    const out = alignVerse(verse(["بِسْمِ", "ٱللَّهِ"]), morph);
    expect(out.map((w) => w.alignment)).toEqual(["exact", "exact"]);
    expect(out[0].morph?.root).toBe("سمو");
  });

  it("flags a letter mismatch as uncertain", () => {
    expect(alignVerse(verse(["بِسْمِ", "رَبِّ"]), morph)[1].alignment).toBe("uncertain");
  });

  it("joins nothing when word counts differ", () => {
    const out = alignVerse(verse(["بِسْمِ"]), morph);
    expect(out[0]).toMatchObject({ alignment: "none", morph: null });
  });
});
