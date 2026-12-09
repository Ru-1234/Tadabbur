"use client";

import { useLocal } from "@/lib/local/storage";
import { JOURNAL_KEY, type JournalEntry } from "@/lib/local/journal";
import { STUDIED_KEY, type StudiedWord } from "@/lib/local/studied";
import styles from "./Journal.module.css";

/** Plain statement of what is stored, where, and how to take it away. Counts are read live from this browser. */
export function PrivacyPanel() {
  const [journal] = useLocal<JournalEntry[]>(JOURNAL_KEY, []);
  const [studied] = useLocal<StudiedWord[]>(STUDIED_KEY, []);
  return (
    <section className={`card ${styles.privacy}`} aria-labelledby="privacy-title">
      <h2 id="privacy-title">Where your reflections live</h2>
      <ul>
        <li>
          <strong>On this device only.</strong> Stored in this browser&apos;s local storage: {journal.length} reflection
          {journal.length === 1 ? "" : "s"} and {studied.length} studied word{studied.length === 1 ? "" : "s"}.
        </li>
        <li>
          <strong>Never uploaded.</strong> There is no account and no database. The app&apos;s server only ever
          receives verse references such as 2:153 to fetch public Quran content.
        </li>
        <li>
          <strong>No AI and no analytics</strong> read what you write.
        </li>
        <li>
          <strong>You stay in control.</strong> Export to Markdown or JSON at any time, or delete everything below.
        </li>
        <li>
          <strong>Good to know:</strong> clearing your browser data, using a private window, or switching
          browser or phone means you won&apos;t see these notes there. Export them if they matter to you. Anyone using
          this browser can open the Journal, so take care on shared devices.
        </li>
      </ul>
    </section>
  );
}
