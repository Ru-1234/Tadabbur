"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { readLocal, useLocal, writeLocal } from "@/lib/local/storage";
import { dueForReview, MASTERY_LABEL, masteryOf, rootProgress, STUDIED_KEY, type Mastery, type StudiedWord } from "@/lib/local/studied";
import { ACTIVITY_KEY, dayKey, streaks } from "@/lib/local/activity";
import { JOURNAL_KEY, type JournalEntry } from "@/lib/local/journal";
import { BACKUP_KEYS, makeBackup, parseBackup, progressMarkdown, type Backup } from "@/lib/local/backup";
import { spacedRoot } from "@/lib/morphology/describe";
import type { QuizStats } from "@/components/practice/QuizRunner";
import practice from "@/components/practice/Practice.module.css";
import styles from "./Progress.module.css";

const LEVELS: Mastery[] = ["new", "learning", "familiar", "mastered"];
const TOTAL_AYAHS = 6236;

function download(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

/** Everything here is computed in the browser from data saved on this device. Nothing is sent anywhere. */
export function ProgressDashboard() {
  const [words, , ready] = useLocal<StudiedWord[]>(STUDIED_KEY, []);
  const [quiz] = useLocal<QuizStats>("quiz-stats", { sessions: 0, correct: 0, answered: 0 });
  const [journal] = useLocal<JournalEntry[]>(JOURNAL_KEY, []);
  const [days] = useLocal<string[]>(ACTIVITY_KEY, []);

  const s = useMemo(() => {
    const ayahs = new Set(words.map((w) => w.loc.split(":").slice(0, 2).join(":")));
    const surahs = new Set(words.map((w) => w.loc.split(":")[0]));
    const levels = Object.fromEntries(LEVELS.map((l) => [l, 0])) as Record<Mastery, number>;
    for (const w of words) levels[masteryOf(w)]++;
    const wordAttempts = words.reduce((n, w) => n + w.attempts, 0);
    const wordCorrect = words.reduce((n, w) => n + w.correct, 0);
    return {
      ayahs: ayahs.size,
      surahs: surahs.size,
      levels,
      roots: rootProgress(words),
      answered: wordAttempts + quiz.answered,
      correct: wordCorrect + quiz.correct,
      due: dueForReview(words).length,
      streak: streaks(days),
    };
  }, [words, quiz, days]);

  const last28 = useMemo(() => {
    const set = new Set(days);
    const today = new Date();
    return Array.from({ length: 28 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 27 + i);
      const k = dayKey(d);
      return { k, on: set.has(k), label: d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) };
    });
  }, [days]);

  if (!ready) return <p className="card muted">Loading the progress saved in this browser…</p>;

  if (words.length === 0 && quiz.answered === 0 && journal.length === 0) {
    return (
      <>
        <div className="card stack">
          <p>Nothing here yet. Your progress starts the first time you tap a word.</p>
          <Link className="btn btn-primary" href="/read/2/153" style={{ alignSelf: "flex-start" }}>
            Start with 2:153
          </Link>
        </div>
        <BackupPanel />
      </>
    );
  }

  return (
    <div className="stack">
      <section className={styles.tiles} aria-label="Summary">
        <Tile value={words.length} label="words studied" />
        <Tile value={s.roots.length} label="roots explored" />
        <Tile value={s.ayahs} label="ayahs studied" />
        <Tile value={s.answered ? `${pct(s.correct, s.answered)}%` : "–"} label={`practice accuracy${s.answered ? ` (${s.correct} of ${s.answered})` : ""}`} />
        <Tile value={s.streak.current} label={`day streak · longest ${s.streak.longest}`} />
        <Tile value={journal.length} label="reflections" />
      </section>

      <section className="card stack" aria-labelledby="levels-h">
        <div className={styles.head}>
          <h2 id="levels-h">Word mastery</h2>
          {s.due > 0 ? (
            <Link className="btn btn-primary" href="/practice">
              Review {s.due} due word{s.due === 1 ? "" : "s"}
            </Link>
          ) : (
            <span className="small muted">Nothing due for review right now.</span>
          )}
        </div>
        {words.length > 0 ? (
          <>
            <div className={styles.bar} role="img" aria-label={LEVELS.map((l) => `${s.levels[l]} ${MASTERY_LABEL[l]}`).join(", ")}>
              {LEVELS.filter((l) => s.levels[l] > 0).map((l) => (
                <span key={l} className={`${styles.seg} ${practice[l]}`} style={{ flexGrow: s.levels[l] }} title={`${MASTERY_LABEL[l]}: ${s.levels[l]} word${s.levels[l] === 1 ? "" : "s"}`} />
              ))}
            </div>
            <ul className={styles.legend}>
              {LEVELS.map((l) => (
                <li key={l} className={`${practice.badge} ${practice[l]}`}>
                  {MASTERY_LABEL[l]} · {s.levels[l]}
                </li>
              ))}
            </ul>
            <p className="small muted">
              A word moves up one level each time you get it right, and comes back later each time: after 1, 3, 7, then
              16 days. A miss sends it back to Learning.
            </p>
          </>
        ) : (
          <p className="muted small">Tap words while studying an ayah to start tracking them.</p>
        )}
      </section>

      {s.roots.length > 0 && (
        <section className="card stack" aria-labelledby="roots-h">
          <h2 id="roots-h">Recently studied roots</h2>
          <ul className={styles.roots}>
            {s.roots.slice(0, 16).map((r) => (
              <li key={r.root}>
                <Link href={`/roots/${encodeURIComponent(r.root)}`} className={styles.root}>
                  <bdi className="arabic">{spacedRoot(r.root)}</bdi>
                  <span className={`${practice.badge} ${practice[r.mastery]}`}>{MASTERY_LABEL[r.mastery]}</span>
                  <span className="small muted">
                    {r.words} word{r.words === 1 ? "" : "s"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.twoCol}>
        <div className="card stack" aria-labelledby="cover-h">
          <h2 id="cover-h">Quran coverage</h2>
          <p className={styles.big}>
            {s.ayahs} <span className="small muted">of {TOTAL_AYAHS.toLocaleString()} ayahs</span>
          </p>
          <div className={styles.meter} role="meter" aria-valuemin={0} aria-valuemax={TOTAL_AYAHS} aria-valuenow={s.ayahs} aria-label="Ayahs studied">
            <span style={{ width: `${Math.max(s.ayahs ? 1 : 0, (s.ayahs / TOTAL_AYAHS) * 100)}%` }} />
          </div>
          <p className="small muted">
            In {s.surahs} of 114 surahs. An ayah counts once you study at least one of its words.
          </p>
        </div>
        <div className="card stack" aria-labelledby="days-h">
          <h2 id="days-h">Last 4 weeks</h2>
          <ol className={styles.days} aria-label="Days with study, practice or reflection">
            {last28.map((d) => (
              <li key={d.k} className={d.on ? styles.dayOn : styles.day} title={`${d.label}${d.on ? ": active" : ""}`}>
                <span className="sr-only">
                  {d.label}: {d.on ? "active" : "no activity"}
                </span>
              </li>
            ))}
          </ol>
          <p className="small muted">A day counts when you study a word, answer a question or write a reflection.</p>
        </div>
      </section>

      <BackupPanel words={words} />
    </div>
  );
}

function Tile({ value, label }: { value: number | string; label: string }) {
  return (
    <div className={`card ${styles.tile}`}>
      <span className={styles.value}>{value}</span>
      <span className="small muted">{label}</span>
    </div>
  );
}

function BackupPanel({ words = [] }: { words?: StudiedWord[] }) {
  const file = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup["data"] | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const stamp = new Date().toISOString().slice(0, 10);

  async function onFile(f: File | undefined) {
    setStatus(null);
    setPending(null);
    if (!f) return;
    const parsed = parseBackup(await f.text());
    if (!parsed.ok) setStatus(parsed.reason);
    else setPending(parsed.data);
    if (file.current) file.current.value = "";
  }

  const count = (d: Backup["data"]) =>
    [
      Array.isArray(d["studied-words"]) && `${d["studied-words"].length} words`,
      Array.isArray(d.journal) && `${d.journal.length} reflections`,
      Array.isArray(d.activity) && `${d.activity.length} active days`,
      d["quiz-stats"] && "quiz results",
      d["mushaf-bookmark"] && "Mushaf bookmark",
    ]
      .filter(Boolean)
      .join(", ");

  return (
    <section className="card stack" id="backup" aria-labelledby="backup-h">
      <h2 id="backup-h">Your data belongs to you</h2>
      <p className="muted small">
        Words, practice history, reflections and streak are stored only in this browser. Export them to keep a copy or
        to move to another device. Importing replaces what is stored here.
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className="btn"
          onClick={() => download(`tadabbur-backup-${stamp}.json`, JSON.stringify(makeBackup((k) => readLocal(k, null)), null, 2), "application/json")}
        >
          Export everything (JSON)
        </button>
        <button type="button" className="btn" disabled={!words.length} onClick={() => download(`tadabbur-progress-${stamp}.md`, progressMarkdown(words), "text/markdown")}>
          Export progress (Markdown)
        </button>
        <label className="btn">
          Import a backup…
          <input ref={file} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
      </div>
      {pending && (
        <div className={styles.confirm} role="alert">
          <p>
            This file has {count(pending) || "no data"}. Replace what is stored in this browser with it?
          </p>
          <div className={styles.actions}>
            <button type="button" className="btn btn-ghost" onClick={() => setPending(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                for (const k of BACKUP_KEYS) if (k in pending) writeLocal(k, pending[k]);
                setPending(null);
                setStatus("Imported. Your progress is restored on this device.");
              }}
            >
              Yes, import
            </button>
          </div>
        </div>
      )}
      {status && (
        <p className="small" role="status">
          {status}
        </p>
      )}
    </section>
  );
}
