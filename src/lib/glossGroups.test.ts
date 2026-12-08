import { describe, expect, it } from "vitest";
import { glossKey, groupByGloss, sampleAcrossLemmas } from "./glossGroups";

describe("glossKey", () => {
  it("ignores case, brackets and punctuation", () => {
    expect(glossKey("(the) Patient.")).toBe("the patient");
  });
});

describe("groupByGloss", () => {
  it("groups occurrences and skips missing glosses", () => {
    const groups = groupByGloss([
      { loc: "1:1:1", arabic: "a", lemma: "L1", gloss: "alpha" },
      { loc: "1:1:2", arabic: "b", lemma: "L2", gloss: "beta" },
      { loc: "1:1:3", arabic: "c", lemma: "L1", gloss: "Alpha" },
      { loc: "1:1:4", arabic: "d", lemma: "L1", gloss: null },
    ]);
    expect(groups.map((g) => [g.gloss, g.occurrences.length])).toEqual([
      ["alpha", 2],
      ["beta", 1],
    ]);
  });
});

describe("sampleAcrossLemmas", () => {
  it("takes turns between lemmas and keeps a required location first", () => {
    const lemmas = { A: ["1:1:1", "1:1:2", "1:1:3"], B: ["2:1:1"] };
    expect(sampleAcrossLemmas(lemmas, 3)).toEqual(["1:1:1", "2:1:1", "1:1:2"]);
    expect(sampleAcrossLemmas(lemmas, 2, "1:1:3")).toEqual(["1:1:3", "1:1:1"]);
  });
});
