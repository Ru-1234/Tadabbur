import Link from "next/link";
import type { Metadata } from "next";
import { getRootIndex } from "@/lib/morphology/store";
import { spacedRoot } from "@/lib/morphology/describe";
import { SourceChip } from "@/components/SourceChip";
import styles from "./roots.module.css";

export const metadata: Metadata = { title: "Common roots" };

export default async function RootsIndex() {
  const roots = Object.values(await getRootIndex())
    .sort((a, b) => b.count - a.count)
    .slice(0, 60);
  return (
    <div className="stack">
      <h1 className="doodle-title">The 60 most frequent roots</h1>
      <p className="muted">
        A small set of roots covers a large share of the Quran&apos;s words. Learning their families pays off quickly.
      </p>
      <SourceChip source="qac" />
      <ol className={styles.rootGrid}>
        {roots.map((r) => (
          <li key={r.root}>
            <Link href={`/roots/${encodeURIComponent(r.root)}`} className={`card ${styles.rootCard}`}>
              <span className="arabic">{spacedRoot(r.root)}</span>
              <span className="small muted">{r.count}×</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
