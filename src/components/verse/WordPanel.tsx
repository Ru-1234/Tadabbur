"use client";

import Link from "next/link";
import type { StudyWord } from "@/lib/align";
import { spacedRoot } from "@/lib/morphology/describe";
import { corpusWordUrl } from "@/lib/sources";
import { SourceChip } from "@/components/SourceChip";
import { Sparkle } from "@/components/Sparkle";
import { Occurrences } from "./Occurrences";
import styles from "./WordPanel.module.css";

type Props = { word: StudyWord; surah: number; verse: number; mock: boolean; onClose: () => void; onPractice?: () => void; onReflect?: () => void };

export function WordPanel({ word, surah, verse, mock, onClose, onPractice, onReflect }: Props) {
  const m = word.morph;
  const loc = `${surah}:${verse}:${word.position}`;
  return (
    <aside className={`card ${styles.panel}`} aria-label="Word study">
      <div className={styles.top}>
        <span className="small muted">Word {word.position} · {loc}</span>
        <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close word panel">
          ✕
        </button>
      </div>

      <p className={`arabic ${styles.arabic}`}>{word.arabic}</p>
      {word.transliteration && <p className={styles.translit}>{word.transliteration}</p>}

      <section className={styles.block}>
        <h3 className={styles.label}>
          <Sparkle size={14} filled /> Meaning here
        </h3>
        {word.gloss ? (
          <>
            <p className={styles.meaning}>{word.gloss}</p>
            <SourceChip source="word-gloss" />
          </>
        ) : (
          <p className="muted small">
            {mock ? "Glosses need the Quran Foundation API (mock mode is on)." : "No sourced gloss for this word."}
          </p>
        )}
      </section>

      {word.alignment === "uncertain" && (
        <p className={styles.warn} role="note">
          The letters of this word differ slightly between the two sources, so the grammar below may belong to a
          different spelling. Check it on the Corpus.
        </p>
      )}

      {m ? (
        <>
          <section className={styles.block}>
            <div className={styles.labelRow}>
              <h3 className={styles.label}>Root</h3>
              <SourceChip source="qac" label="Root · Corpus" />
            </div>
            {m.root ? (
              <>
                <Link href={`/roots/${encodeURIComponent(m.root)}?from=${loc}`} className={styles.root}>
                  <span className="arabic">{spacedRoot(m.root)}</span>
                  <span className="small">See the root family →</span>
                </Link>
                <p className={`small ${styles.note}`}>
                  Related words share letters, not always meaning. Context decides.
                </p>
              </>
            ) : (
              <p className="muted small">The Corpus gives no root for this word (common for particles and pronouns).</p>
            )}
            {m.lemma && (
              <p className="small">
                Dictionary form (lemma): <span className={`arabic ${styles.lemma}`}>{m.lemma}</span>
              </p>
            )}
          </section>

          <section className={styles.block}>
            <div className={styles.labelRow}>
              <h3 className={styles.label}>Grammar</h3>
              <SourceChip source="qac" label="Grammar · Corpus" />
            </div>
            <p className={styles.headline}>{m.grammar.headline}</p>
            {m.grammar.details.length > 0 && (
              <ul className={styles.details}>
                {m.grammar.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
            {m.attached.length > 0 && (
              <ul className={styles.details}>
                {m.attached.map((a, i) => (
                  <li key={i}>
                    <span className="arabic">{a.ar}</span> {a.label}
                  </li>
                ))}
              </ul>
            )}
            <details className="small muted">
              <summary>Technical tags</summary>
              {m.grammar.raw}
            </details>
          </section>
          <section className={styles.block} aria-label="Elsewhere in the Quran">
            <h3 className={styles.label}>Elsewhere in the Quran</h3>
            <Occurrences key={loc} loc={loc} />
          </section>
          <div className={styles.chips}>
            <a className="small" href={corpusWordUrl(surah, verse, word.position)} target="_blank" rel="noreferrer">
              Open on corpus.quran.com ↗
            </a>
          </div>
        </>
      ) : (
        <p className="muted small">
          No morphology could be matched to this word, so none is shown rather than a guess.
        </p>
      )}
      {(onPractice || onReflect) && (
        <section className={styles.block} aria-label="Next steps">
          <h3 className={styles.label}>Next</h3>
          <div className={styles.next}>
            {onPractice && (
              <button type="button" className="btn btn-primary" onClick={onPractice}>
                Practise this word
              </button>
            )}
            {onReflect && (
              <button type="button" className="btn" onClick={onReflect}>
                Reflect on this ayah
              </button>
            )}
          </div>
        </section>
      )}
    </aside>
  );
}
