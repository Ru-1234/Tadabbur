import { describe, expect, it } from "vitest";
import { deleteEntry, parseVerseKey, saveEntry, searchEntries, toMarkdown, type JournalEntry } from "./journal";

const entry = { id: "a", verseKey: "2:153", words: [{ loc: "2:153:5", arabic: "بِٱلصَّبْرِ", gloss: "gloss-x" }], prompt: "P?", text: "My note" };

describe("journal", () => {
  it("creates, updates and deletes entries", () => {
    let list: JournalEntry[] = saveEntry([], entry, new Date("2027-02-20T10:00:00Z"));
    list = saveEntry(list, { ...entry, text: "Edited" }, new Date("2027-02-21T10:00:00Z"));
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ text: "Edited", createdAt: "2027-02-20T10:00:00.000Z", updatedAt: "2027-02-21T10:00:00.000Z" });
    expect(deleteEntry(list, "a")).toEqual([]);
  });

  it("exports Markdown with words and prompt", () => {
    const md = toMarkdown(saveEntry([], entry, new Date("2027-02-20T10:00:00Z")));
    expect(md).toContain("## 2:153 · 2027-02-20");
    expect(md).toContain("Words: بِٱلصَّبْرِ (gloss-x)");
    expect(md).toContain("> P?");
    expect(md).toContain("My note");
  });

  it("searches text, verse and words", () => {
    const list = saveEntry([], entry);
    expect(searchEntries(list, "note")).toHaveLength(1);
    expect(searchEntries(list, "2:153")).toHaveLength(1);
    expect(searchEntries(list, "gloss-x")).toHaveLength(1);
    expect(searchEntries(list, "nothing")).toHaveLength(0);
  });
});

describe("parseVerseKey", () => {
  it("normalises references and rejects invalid ones", () => {
    expect(parseVerseKey("2:153")).toBe("2:153");
    expect(parseVerseKey(" 2 153 ")).toBe("2:153");
    expect(parseVerseKey("115:1")).toBeNull();
    expect(parseVerseKey("abc")).toBeNull();
  });

  it("exports general reflections under a General heading", () => {
    const md = toMarkdown(saveEntry([], { id: "g", verseKey: "", words: [], prompt: null, text: "x" }, new Date("2027-02-20T10:00:00Z")));
    expect(md).toContain("## General · 2027-02-20");
  });
});
