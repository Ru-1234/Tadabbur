import { describe, expect, it } from "vitest";
import { buildIndexes } from "./morphology/parse";
import { buildQuiz } from "./quiz";
import { seededRng } from "./practice";

// QAC lines (GPL): a few words from three roots.
const SAMPLE = [
  "2:153:5:1\tبِ\tP\tP|PREF|LEM:ب",
  "2:153:5:2\tٱل\tP\tDET|PREF|LEM:ال",
  "2:153:5:3\tصَّبْرِ\tN\tROOT:صبر|LEM:صَبْر|M|GEN",
  "2:153:10:1\tٱل\tP\tDET|PREF|LEM:ال",
  "2:153:10:2\tصَّٰبِرِينَ\tN\tACT_PCPL|ROOT:صبر|LEM:صابِر|MP|GEN",
  "4:100:21:1\tيُدْرِكْ\tV\tIMPF|VF:4|ROOT:درك|LEM:أَدْرَكَ|3MS|MOOD:JUS",
  "1:1:2:1\tٱللَّهِ\tN\tPN|ROOT:أله|LEM:اللَّه|GEN",
].join("\n");

describe("buildQuiz", () => {
  const { surahs, roots } = buildIndexes(SAMPLE);
  const lookup = (loc: string) => {
    const [s, v, w] = loc.split(":").map(Number);
    return surahs.get(s)?.[v]?.find((x) => x.w === w);
  };

  it("builds answerable questions whose correct option matches the Corpus", () => {
    const qs = buildQuiz(roots, lookup, seededRng(7), 8);
    expect(qs.length).toBeGreaterThan(3);
    for (const q of qs) {
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.explanation.length).toBeGreaterThan(0);
      if (q.kind === "which-root") expect(q.options[q.answer].replace(/ /g, "")).toBe(lookup(q.words[0].loc)!.root);
      if (q.kind === "verb-form") expect(q.options[q.answer]).toBe("Form IV");
    }
  });

  it("is deterministic per seed", () => {
    expect(buildQuiz(roots, lookup, seededRng(3))).toEqual(buildQuiz(roots, lookup, seededRng(3)));
  });
});
