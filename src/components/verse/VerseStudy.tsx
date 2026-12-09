"use client";

import { useEffect, useState } from "react";
import type { VerseText } from "@/lib/qf/types";
import type { StudyWord } from "@/lib/align";
import { SourceChip } from "@/components/SourceChip";
import { WordPanel } from "./WordPanel";
import { PracticeRunner } from "@/components/practice/PracticeRunner";
import { ReflectPanel } from "@/components/journal/ReflectPanel";
import { useLocal } from "@/lib/local/storage";
import { markActive } from "@/lib/local/markActive";
import { recordStudy, STUDIED_KEY, type StudiedWord } from "@/lib/local/studied";
import styles from "./VerseStudy.module.css";

export type Mode = "study" | "practice" | "reflect";

const MODES: { id: Mode; label: string }[] = [
  { id: "study", label: "Study" },
  { id: "practice", label: "Practice" },
  { id: "reflect", label: "Reflect" },
];

type Props = {
  verse: VerseText;
  words: StudyWord[];
  chapterName: string;
  initialWord: number | null;
  initialMode?: Mode;
};

export function VerseStudy({ verse, words, chapterName, initialWord, initialMode = "study" }: Props) {
  const [showGlosses, setShowGlosses] = useState(true);
  const [selected, setSelected] = useState<number | null>(initialWord);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [practiceWord, setPracticeWord] = useState<number | undefined>(initialMode === "practice" ? initialWord ?? undefined : undefined);
  const mock = verse.origin === "mock";
  const [, setStudied] = useLocal<StudiedWord[]>(STUDIED_KEY, []);
  const current = words.find((w) => w.position === selected) ?? null;

  // Remember studied words on this device so Practice can bring them back later.
  useEffect(() => {
    if (!current) return;
    markActive();
    setStudied((list) =>
      recordStudy(list, {
        loc: `${verse.surah}:${verse.verse}:${current.position}`,
        arabic: current.arabic,
        gloss: current.gloss,
        root: current.morph?.root ?? null,
        lemma: current.morph?.lemma ?? null,
      }),
    );
  }, [current, verse.surah, verse.verse, setStudied]);

  return (
    <>
    <div role="tablist" aria-label="Mode" className={styles.tabs}>
      {MODES.map((m) => (
        <button key={m.id} role="tab" type="button" aria-selected={mode === m.id} className={styles.tab} onClick={() => {
            setMode(m.id);
            if (m.id === "practice") setPracticeWord(undefined);
          }}>
          {m.label}
        </button>
      ))}
    </div>
    {mode === "practice" ? (
      <section className="card">
        <PracticeRunner key={practiceWord ?? 0} verseKey={verse.key} focusWord={practiceWord} />
      </section>
    ) : mode === "reflect" ? (
      <section className="card">
        <p className={`arabic ${styles.reflectAyah}`} dir="rtl" lang="ar">{verse.arabic}</p>
        {verse.translation && <p className="muted small">{verse.translation.text} ({verse.translation.resourceName})</p>}
        <ReflectPanel verseKey={verse.key} />
      </section>
    ) : (
    <section className={current ? styles.layoutWithPanel : styles.layout}>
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
            <p className="muted small">
              {mock
                ? "No translation in mock mode. Tadabbur never fills the gap with generated text."
                : "The Quran Foundation API returned no translation for this ayah. If this happens on every ayah, your API keys may be missing the content.translations.read scope. Tadabbur never fills the gap with generated text."}
            </p>
          )}
        </div>
        <p className={`small muted ${styles.hint}`}>Tap any Arabic word to study it.</p>
      </div>
      {current && (
        <div className={styles.panelSlot}>
          <WordPanel word={current} surah={verse.surah} verse={verse.verse} mock={mock}
            onClose={() => setSelected(null)}
            onPractice={() => {
              setPracticeWord(current.position);
              setMode("practice");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onReflect={() => {
              setMode("reflect");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      )}
    </section>
    )}
    </>
  );
}
