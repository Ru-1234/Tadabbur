// Export and import everything Tadabbur keeps on this device, as one JSON file the learner owns.
import type { StudiedWord } from "./studied";
import { masteryOf, MASTERY_LABEL, rootProgress } from "./studied";
import type { JournalEntry } from "./journal";

export const BACKUP_KEYS = ["studied-words", "journal", "quiz-stats", "activity", "mushaf-bookmark"] as const;
export type BackupKey = (typeof BACKUP_KEYS)[number];

export interface Backup {
  app: "tadabbur";
  version: 1;
  exportedAt: string;
  data: Partial<Record<BackupKey, unknown>>;
}

export function makeBackup(read: (key: BackupKey) => unknown, now = new Date()): Backup {
  const data: Backup["data"] = {};
  for (const k of BACKUP_KEYS) {
    const v = read(k);
    if (v !== null && v !== undefined) data[k] = v;
  }
  return { app: "tadabbur", version: 1, exportedAt: now.toISOString(), data };
}

const isArr = (v: unknown) => Array.isArray(v);
const isObj = (v: unknown) => typeof v === "object" && v !== null && !Array.isArray(v);
const CHECK: Record<BackupKey, (v: unknown) => boolean> = {
  "studied-words": (v) => isArr(v) && (v as unknown[]).every((x) => isObj(x) && typeof (x as StudiedWord).loc === "string"),
  journal: (v) => isArr(v) && (v as unknown[]).every((x) => isObj(x) && typeof (x as JournalEntry).text === "string"),
  "quiz-stats": isObj,
  activity: (v) => isArr(v) && (v as unknown[]).every((x) => typeof x === "string"),
  "mushaf-bookmark": (v) => v === null || isObj(v),
};

/** Reads a backup file. Accepts a full backup, or a journal-only export (a list of entries). */
export function parseBackup(text: string): { ok: true; data: Backup["data"] } | { ok: false; reason: string } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "This file is not valid JSON." };
  }
  if (isArr(json) && CHECK.journal(json)) return { ok: true, data: { journal: json } };
  if (!isObj(json) || (json as Backup).app !== "tadabbur" || !isObj((json as Backup).data)) {
    return { ok: false, reason: "This does not look like a Tadabbur backup." };
  }
  const data: Backup["data"] = {};
  for (const k of BACKUP_KEYS) {
    const v = (json as Backup).data[k];
    if (v === undefined) continue;
    if (!CHECK[k](v)) return { ok: false, reason: `The "${k}" part of this file is damaged, so nothing was imported.` };
    data[k] = v;
  }
  return { ok: true, data };
}

/** A readable summary of learning progress, for people who prefer Markdown to JSON. */
export function progressMarkdown(words: StudiedWord[], now = new Date()): string {
  const lines = [`# My Tadabbur progress`, ``, `Exported ${now.toISOString().slice(0, 10)}. ${words.length} words studied.`, ``];
  lines.push(`## Words`, ``, `| Ayah | Arabic | Meaning here | Root | Level | Correct |`, `|---|---|---|---|---|---|`);
  for (const w of [...words].sort((a, b) => a.loc.localeCompare(b.loc, undefined, { numeric: true }))) {
    lines.push(`| ${w.loc} | ${w.arabic} | ${w.gloss ?? ""} | ${w.root ? [...w.root].join(" ") : ""} | ${MASTERY_LABEL[masteryOf(w)]} | ${w.correct}/${w.attempts} |`);
  }
  const roots = rootProgress(words);
  if (roots.length) {
    lines.push(``, `## Roots`, ``);
    for (const r of roots) lines.push(`- ${[...r.root].join(" ")}: ${r.words} word${r.words === 1 ? "" : "s"}, ${MASTERY_LABEL[r.mastery]}`);
  }
  lines.push(``, `Glosses: Quran Foundation word-by-word. Roots: Quranic Arabic Corpus.`, ``);
  return lines.join("\n");
}
