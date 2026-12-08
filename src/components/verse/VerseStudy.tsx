"use client";

import { useState } from "react";
import type { VerseText } from "@/lib/qf/types";
import type { StudyWord } from "@/lib/align";
import { SourceChip } from "@/components/SourceChip";
import styles from "./VerseStudy.module.css";

type Props = {
  verse: VerseText;
  words: StudyWord[];
  chapterName: string;
  initialWord: number | null;
};

export function VerseStudy({ verse, words, chapterName, initialWord }: Props) {
  const [showGlosses, setShowGlosses] = useState(true);
  const [selected, setSelected] = useState<number | null>(initialWord);
  const mock = verse.origin === "mock";

  return (
    <section className={styles.layout}>
      <div className={`card ${styles.verseCard}`}>
        <header className={styles.verseHeader}>
          <h1 className={styles.ref}>
            {chapterName} <span className={styles.key}>{verse.key}</span>
          </h1>
          <label className={`small ${styles.toggle}`}>
            <input type="checkbox" checked={showGlosses} onChange={(e) => setShowGlosses(e.target.checked)} /> Word glosses
          </label>
        </header>

        <div className={styles.words} dir="rtl" lang="ar">
          {words.map((w) => (
            <button
              key={w.position}
              type="button"
              className={`${styles.word} ${selected === w.position ? styles.selected : ""}`}
              aria-pressed={selected === w.position}
              aria-label={`Word ${w.position}${w.gloss ? `: ${w.gloss}` : ""}`}
              onClick={() => setSelected(w.position === selected ? null : w.position)}
            >
              <span className={`arabic ${styles.wordAr}`}>{w.arabic}</span>
              {showGlosses && <span className={styles.gloss} dir="ltr">{w.gloss ?? "·"}</span>}
            </button>
          ))}
        </div>

        <div className={styles.chips}>
          <SourceChip source={mock ? "mock" : "quran-text"} label={mock ? "Arabic · Quranic Arabic Corpus (mock mode)" : undefined} />
          {!mock && <SourceChip source="word-gloss" />}
        </div>

        <div className={styles.translation}>
          {verse.translation ? (
            <>
              <p>{verse.translation.text}</p>
              <SourceChip source="translation" label={`Translation · ${verse.translation.resourceName}`} />
            </>
          ) : (
            <p className="muted small">No translation in mock mode. Tadabbur never fills the gap with generated text.</p>
          )}
        </div>
        <p className={`small muted ${styles.hint}`}>Tap any Arabic word to study it.</p>
      </div>
    </section>
  );
}
