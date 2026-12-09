import { describe, expect, it } from "vitest";
import { dueForReview, masteryOf, recordAnswer, recordStudy, rootProgress, type StudiedWord } from "./studied";

const base = { loc: "2:153:5", arabic: "بِٱلصَّبْرِ", gloss: "gloss-a", root: "صبر", lemma: "صَبْر" };

describe("studied words", () => {
  it("adds a word once and updates it on restudy", () => {
    let list: StudiedWord[] = recordStudy([], base, new Date("2027-02-20T10:00:00Z"));
    list = recordStudy(list, { ...base, gloss: null }, new Date("2027-02-21T10:00:00Z"));
    expect(list).toHaveLength(1);
    expect(list[0].gloss).toBe("gloss-a");
    expect(list[0].firstStudied).toBe("2027-02-20T10:00:00.000Z");
    expect(list[0].lastStudied).toBe("2027-02-21T10:00:00.000Z");
  });

  it("tracks answers and schedules review by accuracy", () => {
    const t0 = new Date("2027-02-20T10:00:00Z");
    let list = recordStudy([], base, t0);
    expect(dueForReview(list, t0)).toHaveLength(1);
    for (let i = 0; i < 3; i++) list = recordAnswer(list, base.loc, true, t0);
    expect(list[0]).toMatchObject({ attempts: 3, correct: 3 });
    // Box 3 after three right answers: back in 7 days.
    expect(dueForReview(list, new Date("2027-02-26T10:00:00Z"))).toHaveLength(0);
    expect(dueForReview(list, new Date("2027-02-27T10:00:00Z"))).toHaveLength(1);
  });

  it("moves through mastery levels and drops back on a miss", () => {
    let list = recordStudy([], base);
    expect(masteryOf(list[0])).toBe("new");
    list = recordAnswer(list, base.loc, true);
    expect(masteryOf(list[0])).toBe("learning");
    list = recordAnswer(recordAnswer(list, base.loc, true), base.loc, true);
    expect(masteryOf(list[0])).toBe("familiar");
    list = recordAnswer(list, base.loc, true);
    expect(masteryOf(list[0])).toBe("mastered");
    list = recordAnswer(list, base.loc, false);
    expect(list[0].box).toBe(1);
    expect(masteryOf(list[0])).toBe("learning");
  });

  it("estimates a level for records saved before boxes existed", () => {
    expect(masteryOf({ correct: 5, attempts: 5 })).toBe("mastered");
    expect(masteryOf({ correct: 1, attempts: 4 })).toBe("learning");
  });

  it("summarises roots by their weakest word", () => {
    let list = recordStudy([], base);
    list = recordStudy(list, { ...base, loc: "2:155:9" });
    for (let i = 0; i < 4; i++) list = recordAnswer(list, base.loc, true);
    expect(rootProgress(list)).toEqual([expect.objectContaining({ root: "صبر", words: 2, mastery: "new" })]);
  });
});
