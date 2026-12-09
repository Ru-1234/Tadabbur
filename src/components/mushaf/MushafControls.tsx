"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLocal } from "@/lib/local/storage";
import { Sparkle } from "@/components/Sparkle";
import styles from "@/app/mushaf/mushaf.module.css";

export interface MushafBookmark {
  page: number;
  /** "surah:verse" of the first ayah on the page, for display. */
  verseKey: string | null;
  savedAt: string;
}

export const BOOKMARK_KEY = "mushaf-bookmark";

type Props = {
  page: number;
  firstVerseKey: string | null;
  rukus: number[];
  juz: number | null;
  maxPage: number;
  juzCount: number;
  rukuCount: number;
};

/** Go to a parah, ruku or page, and mark where you left off. The mark is kept only in this browser. */
export function MushafControls({ page, firstVerseKey, rukus, juz, maxPage, juzCount, rukuCount }: Props) {
  const router = useRouter();
  const [bookmark, setBookmark, ready] = useLocal<MushafBookmark | null>(BOOKMARK_KEY, null);
  const [pageInput, setPageInput] = useState(String(page));
  const [rukuInput, setRukuInput] = useState(rukus[0] ? String(rukus[0]) : "");
  const marked = bookmark?.page === page;

  const go = (path: string) => router.push(path);

  return (
    <div className={`card ${styles.controls}`}>
      <div className={styles.controlRow}>
        <label className={styles.control}>
          <span className="small">Parah</span>
          <select value={juz ?? ""} onChange={(e) => e.target.value && go(`/mushaf/juz/${e.target.value}`)} aria-label="Go to parah">
            {!juz && <option value="">Choose</option>}
            {Array.from({ length: juzCount }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                Parah {n}
              </option>
            ))}
          </select>
        </label>

        <form
          className={styles.control}
          onSubmit={(e) => {
            e.preventDefault();
            const n = Math.min(rukuCount, Math.max(1, Number(rukuInput) || 1));
            go(`/mushaf/ruku/${n}`);
          }}
        >
          <span className="small">Ruku (1–{rukuCount})</span>
          <span className={styles.inline}>
            <input type="number" min={1} max={rukuCount} value={rukuInput} onChange={(e) => setRukuInput(e.target.value)} aria-label="Ruku number" />
            <button className="btn" type="submit">
              Go
            </button>
          </span>
        </form>

        <form
          className={styles.control}
          onSubmit={(e) => {
            e.preventDefault();
            go(`/mushaf/${Math.min(maxPage, Math.max(1, Number(pageInput) || 1))}`);
          }}
        >
          <span className="small">Page (1–{maxPage})</span>
          <span className={styles.inline}>
            <input type="number" min={1} max={maxPage} value={pageInput} onChange={(e) => setPageInput(e.target.value)} aria-label="Page number" />
            <button className="btn" type="submit">
              Go
            </button>
          </span>
        </form>
      </div>

      <div className={styles.controlRow}>
        {rukus.length > 0 && (
          <span className="small muted">
            This page: ruku {rukus.length > 1 ? `${rukus[0]}–${rukus[rukus.length - 1]}` : rukus[0]}
          </span>
        )}
        {ready && (
          <span className={styles.inline}>
            {marked ? (
              <button type="button" className={`btn ${styles.marked}`} onClick={() => setBookmark(null)} aria-pressed="true">
                <Sparkle size={16} filled className={styles.markIcon} />
                Marked here · remove
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setBookmark({ page, verseKey: firstVerseKey, savedAt: new Date().toISOString() })}
              >
                <Sparkle size={16} className={styles.markIcon} />
                Mark where I left off
              </button>
            )}
            {bookmark && !marked && (
              <Link className="btn" href={`/mushaf/${bookmark.page}`}>
                Continue from page {bookmark.page}
              </Link>
            )}
          </span>
        )}
      </div>
      <p className="small muted" style={{ margin: 0 }}>
        Your mark is saved only in this browser.
      </p>
    </div>
  );
}

/** "Continue where you left off" link for the home page; renders nothing until a mark exists. */
export function ContinueReading() {
  const [bookmark, , ready] = useLocal<MushafBookmark | null>(BOOKMARK_KEY, null);
  if (!ready || !bookmark) return null;
  return (
    <Link className="btn btn-primary" href={`/mushaf/${bookmark.page}`}>
      <Sparkle size={16} filled />
      Continue from page {bookmark.page}
      {bookmark.verseKey ? ` (${bookmark.verseKey})` : ""}
    </Link>
  );
}
