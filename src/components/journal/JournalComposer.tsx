"use client";

import { useState } from "react";
import { useLocal } from "@/lib/local/storage";
import { markActive } from "@/lib/local/markActive";
import { JOURNAL_KEY, PROMPTS, newId, parseVerseKey, saveEntry, type JournalEntry } from "@/lib/local/journal";
import { SourceChip } from "@/components/SourceChip";
import styles from "./Journal.module.css";

/** Write a reflection from the Journal page: optionally tied to an ayah, always private to this browser. */
export function JournalComposer() {
  const [, setJournal] = useLocal<JournalEntry[]>(JOURNAL_KEY, []);
  const [ref, setRef] = useState("");
  const [prompt, setPrompt] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const verseKey = ref.trim() ? parseVerseKey(ref) : "";
  const invalid = verseKey === null;

  function save() {
    if (!text.trim() || invalid) return;
    markActive();
    setJournal((list) => saveEntry(list, { id: newId(), verseKey: verseKey ?? "", prompt, text, words: [] }));
    setText("");
    setPrompt(null);
    setRef("");
    setStatus("Saved in this browser.");
  }

  return (
    <section className={`card ${styles.reflect}`} aria-labelledby="new-reflection">
      <h2 id="new-reflection">New reflection</h2>
      <div className={styles.lock}>
        <span aria-hidden="true">🔒</span> Private by design: saved only in this browser, never uploaded, never read by AI.
      </div>
      <div className={styles.row}>
        <label className={styles.label} htmlFor="reflect-ref" style={{ margin: 0 }}>
          Ayah (optional)
        </label>
        <input
          id="reflect-ref"
          value={ref}
          onChange={(e) => setRef(e.target.value)}
          placeholder="e.g. 2:153"
          style={{ maxWidth: "9rem" }}
          aria-invalid={invalid}
        />
        {invalid && <span className="small" style={{ color: "var(--warn)" }}>Use surah:ayah, like 2:153</span>}
        {verseKey && (
          <a className="small" href={`/read/${verseKey.replace(":", "/")}?mode=reflect`}>
            Open {verseKey} to attach studied words
          </a>
        )}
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
      <label className={styles.label} htmlFor="reflect-text">
        {prompt ?? "Your reflection"}
      </label>
      <textarea
        id="reflect-text"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setStatus(null);
        }}
        placeholder="Write freely. This is just for you."
      />
      <div className={styles.row}>
        <button type="button" className="btn btn-primary" onClick={save} disabled={!text.trim() || invalid}>
          Save reflection
        </button>
        {status && <span className="small" role="status">{status}</span>}
      </div>
    </section>
  );
}
