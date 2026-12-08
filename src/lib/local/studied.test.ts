import { describe, expect, it } from "vitest";
import { dueForReview, recordAnswer, recordStudy, type StudiedWord } from "./studied";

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
    expect(dueForReview(list, new Date("2027-02-22T10:00:00Z"))).toHaveLength(0);
    expect(dueForReview(list, new Date("2027-02-24T10:00:00Z"))).toHaveLength(1);
  });
});
