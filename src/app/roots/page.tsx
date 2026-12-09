import Link from "next/link";
import type { Metadata } from "next";
import { getCorpusStats, getRootIndex } from "@/lib/morphology/store";
import { spacedRoot } from "@/lib/morphology/describe";
import { corpusRootUrl } from "@/lib/text/buckwalter";
import { SourceChip } from "@/components/SourceChip";
import styles from "./roots.module.css";

export const metadata: Metadata = { title: "Most frequent roots" };

const TOP = 60;
const pct = (n: number, d: number) => `${((n / d) * 100).toFixed(1)}%`;

export default async function RootsIndex() {
  const [index, stats] = await Promise.all([getRootIndex(), getCorpusStats()]);
  const roots = Object.values(index).sort((a, b) => b.count - a.count || a.root.localeCompare(b.root, "ar"));
  const top = roots.slice(0, TOP);
  const covered = top.reduce((n, r) => n + r.count, 0);

  return (
    <div className="stack">
      <h1 className="doodle-title">The {TOP} most frequent roots</h1>
      <p className="muted">
        These {TOP} roots account for <strong>{covered.toLocaleString()}</strong> words:{" "}
        <strong>{pct(covered, stats.rootedWords)}</strong> of the words that have a root, and{" "}
        <strong>{pct(covered, stats.words)}</strong> of all {stats.words.toLocaleString()} words in the Quran, as counted
        by the method at the end of this page. Learning their families pays off quickly.
      </p>

      <ol className={styles.rootGrid}>
        {top.map((r, i) => (
          <li key={r.root} className={`card ${styles.rootCard}`}>
            <span className="small muted">#{i + 1}</span>
            <Link href={`/roots/${encodeURIComponent(r.root)}`} className={styles.rootLink}>
              <span className="arabic">{spacedRoot(r.root)}</span>
            </Link>
            <span className="small" style={{ textAlign: "center" }}>
              <strong>{r.count}</strong> words
              <br />
              <span className="muted">{Object.keys(r.lemmas).length} forms</span>
            </span>
            <a className="small tap" href={corpusRootUrl(r.root)} target="_blank" rel="noreferrer">
              Corpus ↗
            </a>
          </li>
        ))}
      </ol>

      <details className={`more ${styles.method}`}>
        <summary>Source and how these counts are made</summary>
        <ul>
          <li>
            <strong>Source:</strong> the Quranic Arabic Corpus morphology v0.4 (University of Leeds, GPL), in the
            community-corrected copy by mustafa0x, which is bundled with this app in <code>data/source/</code>.
          </li>
          <li>
            <strong>Unit counted:</strong> words, not segments. The Corpus splits {stats.words.toLocaleString()} words into{" "}
            {stats.segments.toLocaleString()} segments (prefixes, stems, suffixes). Each word is counted once, under the
            root of its stem.
          </li>
          <li>
            <strong>Words without a root</strong> (most particles and pronouns, some proper nouns) are not counted:{" "}
            {stats.rootedWords.toLocaleString()} of {stats.words.toLocaleString()} words have a root, across{" "}
            {stats.roots.toLocaleString()} distinct roots.
          </li>
          <li>
            <strong>Ranking:</strong> by number of words, highest first; ties are ordered alphabetically.
          </li>
          <li>
            <strong>Why numbers can differ elsewhere:</strong> the corrected copy changes some roots, and other tools may
            count segments, distinct word forms or lemmas instead of words. Each root links to its entry on
            corpus.quran.com so you can compare.
          </li>
          <li>
            <strong>Reproduce it:</strong> run <code>npm run data</code>; the script{" "}
            <code>scripts/build-morphology.ts</code> writes these counts to <code>generated/roots.json</code> and{" "}
            <code>generated/stats.json</code>.
          </li>
        </ul>
        <SourceChip source="qac" />
      </details>
    </div>
  );
}
