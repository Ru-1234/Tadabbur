"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocal } from "@/lib/local/storage";
import { dueForReview, STUDIED_KEY, type StudiedWord } from "@/lib/local/studied";
import { PracticeRunner } from "./PracticeRunner";
import styles from "./Practice.module.css";

/** Reviews words the user studied, one at a time, each in its own verse. Everything stays on device. */
export function PracticeHub() {
  const [studied, , ready] = useLocal<StudiedWord[]>(STUDIED_KEY, []);
  const [session, setSession] = useState<StudiedWord[] | null>(null);
  const [step, setStep] = useState(0);
  const due = useMemo(() => dueForReview(studied), [studied]);

  if (!ready) return null;

  if (session && step < session.length) {
    const w = session[step];
    const [s, v, p] = w.loc.split(":").map(Number);
    return (
      <div className="stack">
        <p className="small muted">
          Review {step + 1} of {session.length} · <Link href={`/read/${s}/${v}?word=${p}`}>{s}:{v}</Link>
        </p>
        <div className="card">
          <PracticeRunner key={w.loc} verseKey={`${s}:${v}`} focusWord={p} compact onDone={() => setStep((n) => n + 1)} />
        </div>
        <button type="button" className="btn" onClick={() => setStep((n) => n + 1)}>
          Skip
        </button>
      </div>
    );
  }

  return (
    <div className="stack">
      <h1 className="doodle-title">Practice</h1>
      {session && <p className="card">Review finished. Well done.</p>}
      {studied.length === 0 ? (
        <p className="muted">
          Words you tap while reading are collected here for review. <Link href="/read/2/153">Start with 2:153</Link>.
        </p>
      ) : (
        <>
          <p className="muted">
            {due.length > 0
              ? `${due.length} word${due.length === 1 ? "" : "s"} ready for review. Each one comes back in its own ayah.`
              : "Nothing is due right now. Words return sooner when you miss them and later when you know them."}
          </p>
          {due.length > 0 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setSession(due.slice(0, 8));
                setStep(0);
              }}
            >
              Review {Math.min(due.length, 8)} words
            </button>
          )}
          <h2>My words</h2>
          <ul className={styles.wordsList}>
            {studied
              .slice()
              .sort((a, b) => b.lastStudied.localeCompare(a.lastStudied))
              .map((w) => {
                const [s, v, p] = w.loc.split(":");
                const pct = w.attempts ? Math.round((w.correct / w.attempts) * 100) : 0;
                return (
                  <li key={w.loc} className={`card ${styles.wordItem}`}>
                    <span>
                      <Link href={`/read/${s}/${v}?word=${p}`} className="small">
                        {s}:{v}
                      </Link>
                      <br />
                      <span className="small muted">{w.gloss ?? "—"}</span>
                      <span className={styles.meter} title={`${w.correct} of ${w.attempts} correct`}>
                        <span style={{ width: `${pct}%` }} />
                      </span>
                    </span>
                    <span className="arabic">{w.arabic}</span>
                  </li>
                );
              })}
          </ul>
          <p className="small muted">Stored only in this browser.</p>
        </>
      )}
    </div>
  );
}
