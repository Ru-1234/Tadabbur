"use client";

import { useMemo, useState } from "react";
import { useLocal } from "@/lib/local/storage";
import { markActive } from "@/lib/local/markActive";
import { STUDIED_KEY, type StudiedWord } from "@/lib/local/studied";
import { JOURNAL_KEY, PROMPTS, newId, saveEntry, deleteEntry, type JournalEntry } from "@/lib/local/journal";
import { SourceChip } from "@/components/SourceChip";
import { SupportNote } from "./SupportNote";
import styles from "./Journal.module.css";

/** Write a private reflection on one ayah, attached to the words studied there. */
export function ReflectPanel({ verseKey }: { verseKey: string }) {
  const [journal, setJournal, ready] = useLocal<JournalEntry[]>(JOURNAL_KEY, []);
  const [studied] = useLocal<StudiedWord[]>(STUDIED_KEY, []);
  const [text, setText] = useState("");
  const [prompt, setPrompt] = useState<string | null>(null);
  const [attached, setAttached] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  const verseWords = useMemo(() => studied.filter((w) => w.loc.startsWith(`${verseKey}:`)), [studied, verseKey]);
  const entries = journal.filter((e) => e.verseKey === verseKey);

  function save() {
    if (!text.trim()) return;
    markActive();
    setJournal((list) =>
      saveEntry(list, {
        id: newId(),
        verseKey,
        prompt,
        text,
        words: verseWords.filter((w) => attached.includes(w.loc)).map((w) => ({ loc: w.loc, arabic: w.arabic, gloss: w.gloss })),
      }),
    );
    setText("");
    setAttached([]);
    setPrompt(null);
    setSaved(true);
  }

  return (
    <div className={styles.reflect}>
      <div className={styles.lock}>
        <span aria-hidden="true">🔒</span> Saved on this device only. Nothing you write here is sent anywhere.
      </div>

      <div>
        <p className={styles.label}>A prompt, if you want one</p>
        <div className={styles.prompts}>
          {PROMPTS.map((p) => (
            <button key={p} type="button" className={`${styles.prompt} ${prompt === p ? styles.promptOn : ""}`} onClick={() => setPrompt(prompt === p ? null : p)}>
              {p}
            </button>
          ))}
        </div>
        <SourceChip source="team" label="Prompts · Tadabbur team" />
      </div>

      {verseWords.length > 0 && (
        <div>
          <p className={styles.label}>Attach words you studied</p>
          <div className={styles.attach} dir="rtl">
            {verseWords.map((w) => {
              const on = attached.includes(w.loc);
              return (
                <button
                  key={w.loc}
                  type="button"
                  aria-pressed={on}
                  className={`${styles.wordChip} ${on ? styles.wordOn : ""}`}
                  onClick={() => setAttached((a) => (on ? a.filter((x) => x !== w.loc) : [...a, w.loc]))}
                >
                  <span className="arabic">{w.arabic}</span>
                  {w.gloss && <span className="small" dir="ltr">{w.gloss}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <label className={styles.label} htmlFor={`reflect-${verseKey}`}>
        {prompt ?? "Your reflection"}
      </label>
      <textarea
        id={`reflect-${verseKey}`}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
        placeholder="Write freely. This is just for you."
      />
      <div className={styles.row}>
        <button type="button" className="btn btn-primary" onClick={save} disabled={!text.trim()}>
          Save reflection
        </button>
        {saved && <span className="small" role="status">Saved on this device.</span>}
      </div>

      {ready && entries.length > 0 && (
        <div className="stack">
          <p className={styles.label}>Your earlier reflections on {verseKey}</p>
          {entries.map((e) => (
            <EntryCard key={e.id} entry={e} onDelete={() => setJournal((l) => deleteEntry(l, e.id))} />
          ))}
        </div>
      )}
      <SupportNote />
    </div>
  );
}

export function EntryCard({ entry, onDelete, showVerse }: { entry: JournalEntry; onDelete: () => void; showVerse?: boolean }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <article className={`card ${styles.entry}`}>
      <header className={styles.entryHead}>
        <span className="small muted">
          {showVerse &&
            (entry.verseKey ? (
              <a href={`/read/${entry.verseKey.replace(":", "/")}`} className={styles.verseLink}>
                {entry.verseKey}
              </a>
            ) : (
              <span className={styles.verseLink}>General</span>
            ))}{" "}
          {new Date(entry.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
        </span>
        {confirming ? (
          <span className={styles.row}>
            <button type="button" className="btn btn-ghost small" onClick={() => setConfirming(false)}>
              Keep
            </button>
            <button type="button" className="btn small" onClick={onDelete}>
              Delete
            </button>
          </span>
        ) : (
          <button type="button" className="btn btn-ghost small" onClick={() => setConfirming(true)} aria-label="Delete reflection">
            ✕
          </button>
        )}
      </header>
      {entry.prompt && <p className={styles.entryPrompt}>{entry.prompt}</p>}
      <p className={styles.entryText}>{entry.text}</p>
      {entry.words.length > 0 && (
        <div className={styles.attach} dir="rtl">
          {entry.words.map((w) => (
            <span key={w.loc} className={styles.wordChip}>
              <span className="arabic">{w.arabic}</span>
              {w.gloss && <span className="small" dir="ltr">{w.gloss}</span>}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
