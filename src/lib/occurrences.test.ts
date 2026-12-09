import { describe, expect, it } from "vitest";
import { context, findOccurrences, spread } from "./occurrences";
import type { MorphWord, RootIndex } from "./morphology/types";

const mw = (w: number, ar: string): MorphWord => ({ w, ar, segments: [], root: "صبر", lemma: "صَبْر" });
const surah = { 153: [mw(1, "a"), mw(2, "b"), mw(3, "c"), mw(4, "d"), mw(5, "e")], 45: [mw(1, "x"), mw(2, "y")] };
const index = { صبر: { root: "صبر", count: 3, lemmas: { صَبْر: ["2:45:2", "2:153:3", "2:153:5"] } } } as RootIndex;

describe("occurrences", () => {
  it("spreads a long list evenly", () => {
    expect(spread([1, 2, 3, 4, 5, 6, 7, 8], 4)).toEqual([1, 3, 5, 7]);
  });
  it("takes two words of context each side", () => {
    expect(context(surah[153], 3)).toEqual({ before: "a b", word: "c", after: "d e" });
  });
  it("lists other places of the same lemma, not this one", async () => {
    const r = await findOccurrences("2:153:3", mw(3, "c"), index, async () => surah);
    expect(r).toMatchObject({ lemmaCount: 3, rootCount: 3, rootForms: 1 });
    expect(r.items.map((i) => i.loc)).toEqual(["2:45:2", "2:153:5"]);
    expect(r.items[0]).toMatchObject({ before: "x", word: "y", after: "" });
  });
});
