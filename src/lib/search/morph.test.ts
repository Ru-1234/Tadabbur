import { describe, expect, it } from "vitest";
import { resolveRoot, searchMorphology } from "./morph";
import type { RootIndex, SurahMorphology } from "../morphology/types";

const index = { علم: {}, أمن: {}, صبر: {} } as unknown as RootIndex;

const surah: SurahMorphology = {
  1: [
    { w: 1, ar: "يَعْلَمُ", root: "علم", lemma: "عَلِمَ", segments: [{ ar: "يَعْلَمُ", cls: "V", tags: ["IMPF", "3MS"], role: "stem", root: "علم", verbForm: 1 }] },
    { w: 2, ar: "ٱلْمُؤْمِنُونَ", root: "أمن", lemma: "مُؤْمِن", segments: [{ ar: "ٱلْمُؤْمِنُونَ", cls: "N", tags: ["ACT_PCPL", "MP", "NOM"], role: "stem", root: "أمن", verbForm: 4 }] },
  ],
  2: [{ w: 1, ar: "عَلِمَ", root: "علم", lemma: "عَلِمَ", segments: [{ ar: "عَلِمَ", cls: "V", tags: ["PERF", "3MS"], role: "stem", root: "علم", verbForm: 1 }] }],
};

describe("resolveRoot", () => {
  it("accepts spaced Arabic, alef for hamza, and Buckwalter", () => {
    expect(resolveRoot("ع ل م", index)).toEqual(["علم"]);
    expect(resolveRoot("امن", index)).toEqual(["أمن"]);
    expect(resolveRoot("Sbr", index)).toEqual(["صبر"]);
    expect(resolveRoot("xyz", index)).toEqual([]);
    // English words are not read as Buckwalter: "e" is not a Buckwalter letter.
    expect(resolveRoot("hell", { هلل: {} } as unknown as RootIndex)).toEqual([]);
  });
});

describe("searchMorphology", () => {
  it("groups words of a root by dictionary form", () => {
    const r = searchMorphology([[2, surah]], { roots: ["علم"], form: null, kind: "any", surah: null });
    expect(r.total).toBe(2);
    expect(r.verses).toBe(2);
    expect(r.groups[0]).toMatchObject({ lemma: "عَلِمَ", count: 2 });
  });
  it("filters by verb form and word type", () => {
    expect(searchMorphology([[2, surah]], { roots: [], form: 4, kind: "active-participle", surah: null }).total).toBe(1);
    expect(searchMorphology([[2, surah]], { roots: [], form: null, kind: "perfect", surah: null }).groups[0].hits[0].loc).toBe("2:2:1");
  });
});
