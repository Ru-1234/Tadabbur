// Turns QAC tags into plain English. Labels describe the grammar tag only; they never add meaning.
import type { MorphWord, Segment } from "./types.ts";
import { stemOf } from "./parse.ts";

const CLASS: Record<string, string> = { N: "Noun", V: "Verb", P: "Particle" };

/** Stem tags that refine the part of speech. */
const POS_TAGS: Record<string, string> = {
  PN: "Proper noun",
  ADJ: "Adjective",
  PRON: "Pronoun",
  DEM: "Demonstrative (this / that)",
  REL: "Relative pronoun (who / which)",
  T: "Adverb of time",
  LOC: "Adverb of place",
  VN: "Verbal noun",
  ACT_PCPL: "Active participle (the one who does)",
  PASS_PCPL: "Passive participle (the one to whom it is done)",
  NV: "Verbal interjection",
  INL: "Quranic initials (disjoined letters)",
  CONJ: "Conjunction",
  SUB: "Subordinating conjunction",
  NEG: "Negative particle",
  INTG: "Interrogative particle",
  COND: "Conditional particle",
  VOC: "Vocative particle",
  EMPH: "Emphatic particle",
  RES: "Restriction particle",
  CERT: "Particle of certainty",
  FUT: "Future particle",
  PRO: "Prohibition particle",
  EXP: "Exceptive particle",
  REM: "Resumption particle",
  CIRC: "Circumstantial particle",
  RSLT: "Result particle",
  SUP: "Supplemental particle",
  PRP: "Particle of purpose",
  CAUS: "Particle of cause",
  AMD: "Amendment particle",
  ANS: "Answer particle",
  AVR: "Aversion particle",
  EXH: "Exhortation particle",
  EXL: "Explanation particle",
  INC: "Inceptive particle",
  INT: "Particle of interpretation",
  PREV: "Preventive particle",
  RET: "Retraction particle",
  SUR: "Surprise particle",
  EQ: "Equalization particle",
  COM: "Comitative particle",
  DET: "Definite article (al-)",
  P: "Preposition",
  IMPV: "Imperative",
};

const ASPECT: Record<string, string> = {
  PERF: "Perfect (completed action, usually past)",
  IMPF: "Imperfect (ongoing action, present or future)",
  IMPV: "Imperative (a command)",
};

const CASE: Record<string, string> = {
  NOM: "Nominative case",
  ACC: "Accusative case",
  GEN: "Genitive case",
};

const MOOD: Record<string, string> = {
  IND: "Indicative mood",
  SUBJ: "Subjunctive mood",
  JUS: "Jussive mood",
};

const PERSON: Record<string, string> = { "1": "1st person", "2": "2nd person", "3": "3rd person" };
const GENDER: Record<string, string> = { M: "masculine", F: "feminine" };
const NUMBER: Record<string, string> = { S: "singular", D: "dual", P: "plural" };

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/** "3MS" -> "3rd person masculine singular"; "FP" -> "feminine plural"; "P" alone is ambiguous with preposition, handled by caller. */
export function describePGN(tag: string): string | null {
  const m = /^([123])?([MF])?([SDP])?$/.exec(tag);
  if (!m || (!m[1] && !m[2] && !m[3]) || tag === "P") return null;
  return [m[1] && PERSON[m[1]], m[2] && GENDER[m[2]], m[3] && NUMBER[m[3]]].filter(Boolean).join(" ");
}

export function segmentPOS(seg: Segment): string {
  for (const t of seg.tags) if (POS_TAGS[t] && !(t === "IMPV" && seg.cls === "V")) return POS_TAGS[t];
  return CLASS[seg.cls] ?? seg.cls;
}

export interface Description {
  /** Short headline, e.g. "Verb · Form IV". */
  headline: string;
  /** Plain-language feature lines. */
  details: string[];
  /** Raw tags for learners who want the technical labels. */
  raw: string;
}

export function describeSegment(seg: Segment): Description {
  const details: string[] = [];
  const pos = segmentPOS(seg);
  let headline = pos;
  if (seg.cls === "V") {
    headline = "Verb";
    if (seg.verbForm) headline += ` · Form ${ROMAN[seg.verbForm] ?? seg.verbForm}`;
  }
  for (const t of seg.tags) {
    if (seg.cls === "V" && ASPECT[t]) details.push(ASPECT[t]);
    else if (CASE[t]) details.push(CASE[t]);
    else if (t === "PASS") details.push("Passive voice");
    else if (t === "INDEF") details.push("Indefinite");
    else if (seg.cls !== "P") {
      const pgn = describePGN(t);
      if (pgn) details.push(pgn.charAt(0).toUpperCase() + pgn.slice(1));
    }
  }
  if (seg.mood && MOOD[seg.mood]) details.push(MOOD[seg.mood]);
  const raw = [seg.cls, ...seg.tags, seg.verbForm ? `VF:${seg.verbForm}` : "", seg.mood ? `MOOD:${seg.mood}` : ""]
    .filter(Boolean)
    .join(" · ");
  return { headline, details, raw };
}

export function describeWord(word: MorphWord): { stem: Description; attached: { ar: string; label: string }[] } {
  const stem = stemOf(word.segments);
  const attached = word.segments
    .filter((s) => s !== stem)
    .map((s) => {
      const d = describeSegment(s);
      const pgn = s.tags.map(describePGN).find(Boolean);
      const label = s.tags.includes("PRON") && pgn ? `Attached pronoun (${pgn})` : d.headline;
      return { ar: s.ar, label: `${s.role === "prefix" ? "Prefix" : "Suffix"}: ${label}` };
    });
  return { stem: describeSegment(stem), attached };
}

/** "صبر" -> "ص ب ر" */
export function spacedRoot(root: string): string {
  return [...root].join(" ");
}
