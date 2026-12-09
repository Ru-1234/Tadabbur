import { describe, expect, it } from "vitest";
import { addDay, streaks } from "./activity";

const d = (s: string) => new Date(`${s}T12:00:00`);

describe("activity streaks", () => {
  it("adds each day once", () => {
    expect(addDay(addDay([], d("2027-02-20")), d("2027-02-20"))).toEqual(["2027-02-20"]);
  });
  it("counts the current and longest run", () => {
    const days = ["2027-02-10", "2027-02-11", "2027-02-12", "2027-02-18", "2027-02-19"];
    expect(streaks(days, d("2027-02-20"))).toEqual({ current: 2, longest: 3 });
    expect(streaks(days, d("2027-02-19"))).toEqual({ current: 2, longest: 3 });
    expect(streaks(days, d("2027-02-22")).current).toBe(0);
  });
});
