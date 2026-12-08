import { describe, expect, it } from "vitest";
import { buildIndexes, parseLine, stemOf } from "./parse";
import { describeWord, describePGN, spacedRoot } from "./describe";

// Lines copied from data/source/quran-morphology.txt (Quranic Arabic Corpus, GPL).
const SAMPLE = [
  "1:1:1:1\tبِ\tP\tP|PREF|LEM:ب",
  "1:1:1:2\tسْمِ\tN\tROOT:سمو|LEM:اسْم|M|GEN",
  "1:1:2:1\tٱللَّهِ\tN\tPN|ROOT:أله|LEM:اللَّه|GEN",
  "4:100:21:1\tيُدْرِكْ\tV\tIMPF|VF:4|ROOT:درك|LEM:أَدْرَكَ|3MS|MOOD:JUS",
  "4:100:21:2\tهُ\tN\tPRON|SUFF|3MS",
].join("\n");

describe("parseLine", () => {
  it("reads location, role, root, lemma and features", () => {
    const p = parseLine("4:100:21:1\tيُدْرِكْ\tV\tIMPF|VF:4|ROOT:درك|LEM:أَدْرَكَ|3MS|MOOD:JUS")!;
    expect([p.s, p.v, p.w, p.seg]).toEqual([4, 100, 21, 1]);
    expect(p.segment).toMatchObject({ cls: "V", role: "stem", root: "درك", verbForm: 4, mood: "JUS" });
    expect(p.segment.tags).toEqual(["IMPF", "3MS"]);
  });

  it("marks prefixes and suffixes", () => {
    expect(parseLine("1:1:1:1\tبِ\tP\tP|PREF|LEM:ب")!.segment.role).toBe("prefix");
    expect(parseLine("4:100:21:2\tهُ\tN\tPRON|SUFF|3MS")!.segment.role).toBe("suffix");
  });

  it("ignores blank and malformed lines", () => {
    expect(parseLine("")).toBeNull();
    expect(parseLine("not a line")).toBeNull();
  });
});

describe("buildIndexes", () => {
  const { surahs, roots } = buildIndexes(SAMPLE);

  it("groups segments into words and joins their Arabic", () => {
    const w1 = surahs.get(1)![1][0];
    expect(w1.ar).toBe("بِسْمِ");
    expect(w1.root).toBe("سمو");
    expect(stemOf(w1.segments).lemma).toBe("اسْم");
  });

  it("indexes root occurrences by lemma", () => {
    expect(roots["درك"]).toEqual({ root: "درك", count: 1, lemmas: { "أَدْرَكَ": ["4:100:21"] } });
    expect(roots["أله"].count).toBe(1);
  });
});

describe("describe", () => {
  const { surahs } = buildIndexes(SAMPLE);

  it("describes a verb in plain language", () => {
    const d = describeWord(surahs.get(4)![100][0]);
    expect(d.stem.headline).toBe("Verb · Form IV");
    expect(d.stem.details).toContain("Imperfect (ongoing action, present or future)");
    expect(d.stem.details).toContain("3rd person masculine singular");
    expect(d.stem.details).toContain("Jussive mood");
    expect(d.attached).toEqual([{ ar: "هُ", label: "Suffix: Attached pronoun (3rd person masculine singular)" }]);
  });

  it("describes nouns with case and attached preposition", () => {
    const d = describeWord(surahs.get(1)![1][0]);
    expect(d.stem.headline).toBe("Noun");
    expect(d.stem.details).toEqual(["Masculine", "Genitive case"]);
    expect(d.attached[0].label).toBe("Prefix: Preposition");
  });

  it("formats person/gender/number and roots", () => {
    expect(describePGN("2FP")).toBe("2nd person feminine plural");
    expect(describePGN("MS")).toBe("masculine singular");
    expect(describePGN("ACC")).toBeNull();
    expect(spacedRoot("صبر")).toBe("ص ب ر");
  });
});
