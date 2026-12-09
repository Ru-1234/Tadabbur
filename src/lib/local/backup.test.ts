import { describe, expect, it } from "vitest";
import { makeBackup, parseBackup, progressMarkdown } from "./backup";
import { recordAnswer, recordStudy } from "./studied";

describe("backup", () => {
  it("round-trips through JSON", () => {
    const store: Record<string, unknown> = { "studied-words": [{ loc: "2:153:5" }], activity: ["2027-02-20"] };
    const b = makeBackup((k) => store[k] ?? null, new Date("2027-02-20T00:00:00Z"));
    expect(Object.keys(b.data)).toEqual(["studied-words", "activity"]);
    const parsed = parseBackup(JSON.stringify(b));
    expect(parsed).toEqual({ ok: true, data: b.data });
  });

  it("accepts a journal-only export", () => {
    expect(parseBackup(JSON.stringify([{ id: "a", text: "hi" }]))).toMatchObject({ ok: true, data: { journal: [{ text: "hi" }] } });
  });

  it("rejects other files and damaged parts", () => {
    expect(parseBackup("not json").ok).toBe(false);
    expect(parseBackup(JSON.stringify({ hello: 1 })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: "tadabbur", version: 1, data: { activity: [1, 2] } })).ok).toBe(false);
  });

  it("summarises progress as Markdown", () => {
    let list = recordStudy([], { loc: "2:153:5", arabic: "بِٱلصَّبْرِ", gloss: "with patience", root: "صبر", lemma: null });
    list = recordAnswer(list, "2:153:5", true);
    const md = progressMarkdown(list);
    expect(md).toContain("| 2:153:5 | بِٱلصَّبْرِ | with patience | ص ب ر | Learning | 1/1 |");
    expect(md).toContain("- ص ب ر: 1 word, Learning");
  });
});
