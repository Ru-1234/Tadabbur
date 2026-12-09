// Private reflections. Stored only in this browser; export and delete are always one tap away.

export interface JournalEntry {
  id: string;
  /** "surah:verse", or "" for a general reflection not tied to one ayah. */
  verseKey: string;
  /** Words the user chose to attach, as studied. */
  words: { loc: string; arabic: string; gloss: string | null }[];
  prompt: string | null;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export const JOURNAL_KEY = "journal";

/** Reflection prompts written by the Tadabbur team. They ask about the text, never about the reader's problems. */
export const PROMPTS = [
  "Which word in this ayah stood out to you, and why?",
  "Is there a word whose gloss surprised you? What did you expect?",
  "How is this word's meaning here different from how its root is used elsewhere?",
  "What questions does this ayah raise for you?",
  "Which word do you want to remember, and how will you recognise it next time?",
  "What would you like to ask a teacher about this ayah?",
] as const;

export function newId(now = Date.now(), rand = Math.random): string {
  return `${now.toString(36)}-${Math.floor(rand() * 1e8).toString(36)}`;
}

export function saveEntry(list: JournalEntry[], entry: Omit<JournalEntry, "createdAt" | "updatedAt">, now = new Date()): JournalEntry[] {
  const iso = now.toISOString();
  const existing = list.find((e) => e.id === entry.id);
  if (existing) return list.map((e) => (e.id === entry.id ? { ...existing, ...entry, updatedAt: iso } : e));
  return [{ ...entry, createdAt: iso, updatedAt: iso }, ...list];
}

export function deleteEntry(list: JournalEntry[], id: string): JournalEntry[] {
  return list.filter((e) => e.id !== id);
}

export function toMarkdown(list: JournalEntry[]): string {
  const lines = ["# My Tadabbur reflections", ""];
  for (const e of [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    lines.push(`## ${e.verseKey || "General"} · ${e.createdAt.slice(0, 10)}`, "");
    if (e.words.length) lines.push(`Words: ${e.words.map((w) => `${w.arabic}${w.gloss ? ` (${w.gloss})` : ""}`).join(", ")}`, "");
    if (e.prompt) lines.push(`> ${e.prompt}`, "");
    lines.push(e.text.trim(), "");
  }
  return lines.join("\n");
}

export function searchEntries(list: JournalEntry[], q: string): JournalEntry[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return list;
  return list.filter(
    (e) =>
      e.text.toLowerCase().includes(needle) ||
      e.verseKey.includes(needle) ||
      e.words.some((w) => w.arabic.includes(q.trim()) || w.gloss?.toLowerCase().includes(needle)),
  );
}

/** Accepts "2:153" (also "2 153" or "2.153"); returns the normalised key or null. Empty input means a general note. */
export function parseVerseKey(input: string): string | null {
  const m = /^\s*(\d{1,3})\s*[:.\s]\s*(\d{1,3})\s*$/.exec(input);
  if (!m) return null;
  const [s, v] = [Number(m[1]), Number(m[2])];
  return s >= 1 && s <= 114 && v >= 1 ? `${s}:${v}` : null;
}
