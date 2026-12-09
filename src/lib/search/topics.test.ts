import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allTopicRoots, stem, topicRoots } from "./topics";

describe("topic index", () => {
  it("finds roots for English words and their forms", () => {
    expect(topicRoots("patience")[0].roots).toEqual(["صبر"]);
    expect(topicRoots("Patient")[0].roots).toEqual(["صبر"]);
    expect(topicRoots("believers")[0].roots).toEqual(["أمن"]);
    expect(topicRoots("hell")[0].roots).toContain("جحم");
    expect(topicRoots("the mercy of god").map((m) => m.word)).toEqual(["mercy", "god"]);
    expect(topicRoots("ilm")).toEqual([]);
  });

  it("stems lightly", () => {
    expect(stem("forgiving")).toBe("forgiv");
    expect(stem("mercies")).toBe("mercy");
  });

  it.runIf(existsSync("generated/roots.json"))("only names roots that exist in the Corpus", () => {
    const index = JSON.parse(readFileSync("generated/roots.json", "utf8")) as Record<string, unknown>;
    expect(allTopicRoots().filter((r) => !index[r])).toEqual([]);
  });
});
