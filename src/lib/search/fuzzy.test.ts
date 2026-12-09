import { describe, expect, it } from "vitest";
import { fuzzyRoots } from "./fuzzy";
import type { RootIndex } from "../morphology/types";

const entry = (root: string, count: number, lemmas: string[]) => ({ root, count, lemmas: Object.fromEntries(lemmas.map((l) => [l, []])) });
const index: RootIndex = {
  علم: entry("علم", 854, ["عَلِمَ", "عِلْم", "عالِم"]),
  ألم: entry("ألم", 72, ["أَلِيم"]),
  صبر: entry("صبر", 103, ["صَبْر", "صابِر"]),
  رحم: entry("رحم", 339, ["رَحْمَة", "رَحْمٰن", "رَحِيم"]),
  سلم: entry("سلم", 140, ["مُسْلِم", "سَلام"]),
  ذكر: entry("ذكر", 292, ["ذِكْر"]),
};
const roots = (q: string) => fuzzyRoots(q, index).map((m) => m.root);

describe("fuzzyRoots", () => {
  it("reads everyday spellings", () => {
    expect(roots("ilm")[0]).toBe("علم");
    expect(roots("'ilm")[0]).toBe("علم");
    expect(roots("sabr")[0]).toBe("صبر");
    expect(roots("rahma")[0]).toBe("رحم");
    expect(roots("dhikr")[0]).toBe("ذكر");
    expect(roots("zikr")[0]).toBe("ذكر");
  });

  it("puts the most frequent root first among equal matches", () => {
    expect(roots("ilm").slice(0, 2)).toEqual(["علم", "ألم"]);
  });

  it("matches through dictionary forms and plural endings", () => {
    const m = fuzzyRoots("rahman", index)[0];
    expect(m).toMatchObject({ root: "رحم", cost: 0, via: "رَحْمٰن" });
    expect(roots("muslimeen")[0]).toBe("سلم");
  });

  it("strips attached letters from Arabic words", () => {
    expect(roots("العلماء")[0]).toBe("علم");
    expect(roots("والصابرين")[0]).toBe("صبر");
  });

  it("does not guess from too little or unrelated input", () => {
    expect(roots("a")).toEqual([]);
    expect(roots("xyz")).toEqual([]);
  });
});
