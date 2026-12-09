"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocal, removeLocal } from "@/lib/local/storage";
import { JOURNAL_KEY, deleteEntry, searchEntries, toMarkdown, type JournalEntry } from "@/lib/local/journal";
import { STUDIED_KEY } from "@/lib/local/studied";
import { EntryCard } from "./ReflectPanel";
import { SupportNote } from "./SupportNote";
import { JournalComposer } from "./JournalComposer";
import { PrivacyPanel } from "./PrivacyPanel";
import { FlowSteps } from "@/components/FlowSteps";
import styles from "./Journal.module.css";

function download(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

export function JournalPage() {
  const [journal, setJournal, ready] = useLocal<JournalEntry[]>(JOURNAL_KEY, []);
  const [q, setQ] = useState("");
  const [wipe, setWipe] = useState(false);
  if (!ready) return null;
  const shown = searchEntries(journal, q);
  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <div className="stack">
      <FlowSteps current="reflect" />
      <h1 className="doodle-title">Journal</h1>
      <p className="muted">
        A private place to reflect on what you learned. Write here, or from the Reflect tab of any ayah to attach the
        words you studied.
      </p>
      <PrivacyPanel />
      <JournalComposer />
      <h2>Your reflections</h2>
      <div className={styles.toolbar}>
        <input type="search" placeholder="Search reflections" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search reflections" />
        <button type="button" className="btn" disabled={!journal.length} onClick={() => download(`tadabbur-${stamp}.md`, toMarkdown(journal), "text/markdown")}>
          Export Markdown
        </button>
        <button type="button" className="btn" disabled={!journal.length} onClick={() => download(`tadabbur-${stamp}.json`, JSON.stringify(journal, null, 2), "application/json")}>
          Export JSON
        </button>
        {wipe ? (
          <>
            <span className="small">Delete all reflections and studied words on this device?</span>
            <button type="button" className="btn btn-ghost" onClick={() => setWipe(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                removeLocal(JOURNAL_KEY);
                removeLocal(STUDIED_KEY);
                setWipe(false);
              }}
            >
              Yes, delete everything
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={() => setWipe(true)}>
            Delete all…
          </button>
        )}
      </div>
      {journal.length === 0 ? (
        <p className="card muted">
          No reflections yet. Write one above, or open an ayah, study a few words, then choose <strong>Reflect</strong>.{" "}
          <Link href="/read/2/153?mode=reflect">Try 2:153</Link>
        </p>
      ) : (
        shown.map((e) => <EntryCard key={e.id} entry={e} showVerse onDelete={() => setJournal((l) => deleteEntry(l, e.id))} />)
      )}
      <SupportNote />
    </div>
  );
}
