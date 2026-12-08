import { describe, expect, it } from "vitest";
import { normalizeVerse, stripTranslationHtml } from "./normalize";
import { sameSkeleton, skeleton } from "../text/arabic";

describe("stripTranslationHtml", () => {
  it("removes footnote markers and tags", () => {
    expect(stripTranslationHtml("Text one<sup foot_note=1>1</sup> and <i>two</i>&nbsp;more")).toBe("Text one and two more");
  });
});

describe("normalizeVerse", () => {
  // Synthetic placeholders: Quran Foundation content is not stored in this repository.
  const raw = {
    verse_key: "2:153",
    verse_number: 153,
    text_uthmani: "W1 W2",
    words: [
      { position: 1, char_type_name: "word", text_uthmani: "W1", translation: { text: "gloss-1" } },
      { position: 2, char_type_name: "word", text_uthmani: "W2", translation: { text: " " } },
      { position: 3, char_type_name: "end", text_uthmani: "١٥٣" },
    ],
    translations: [{ resource_id: 20, text: "translation<sup foot_note=9>1</sup>" }],
  };

  it("keeps only real words and treats empty glosses as missing", () => {
    const v = normalizeVerse(raw, "Translation #20");
    expect(v.words.map((w) => w.position)).toEqual([1, 2]);
    expect(v.words[0].gloss).toBe("gloss-1");
    expect(v.words[1].gloss).toBeNull();
    expect(v.translation).toEqual({ text: "translation", resourceName: "Translation #20", resourceId: 20 });
    expect([v.surah, v.verse]).toEqual([2, 153]);
  });
});

describe("Arabic skeleton comparison", () => {
  // Same word written with and without full Uthmani marks (QAC data, GPL).
  it("ignores diacritics and alef variants", () => {
    expect(skeleton("ٱللَّهِ")).toBe("الله");
    expect(sameSkeleton("بِسْمِ", "بسم")).toBe(true);
    expect(sameSkeleton("ٱلصَّـٰبِرِينَ", "الصابرين")).toBe(false); // dagger alef is a mark, not a letter
    expect(sameSkeleton("ٱلصَّـٰبِرِينَ", "الصبرين")).toBe(true);
    expect(sameSkeleton("بِسْمِ", "رَبِّ")).toBe(false);
  });
});
