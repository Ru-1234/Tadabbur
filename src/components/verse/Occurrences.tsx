"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { OccurrenceResult } from "@/lib/occurrences";
import { SourceChip } from "@/components/SourceChip";
import styles from "./WordPanel.module.css";

/** "Elsewhere in the Quran": the same dictionary form in other ayahs, with a little context. Corpus only. */
export function Occurrences({ loc }: { loc: string }) {
  const [data, setData] = useState<OccurrenceResult | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/occurrences?loc=${loc}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: OccurrenceResult) => alive && setData(d))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [loc]);

  if (failed) return null;
  if (!data) return <p className="small muted">Finding other occurrences…</p>;
  if (!data.root) {
    return <p className="small muted">Occurrences are listed for words with a root. This word has none in the Corpus.</p>;
  }
  if (!data.lemma || data.lemmaCount <= 1) {
    return <p className="small muted">This dictionary form appears only here in the Quran.</p>;
  }
  return (
    <>
      <p className="small" style={{ margin: "0 0 0.4rem" }}>
        This dictionary form appears <strong>{data.lemmaCount}</strong> times. Some of the other places:
      </p>
      <ul className={styles.occList}>
        {data.items.map((o) => {
          const [s, v, w] = o.loc.split(":");
          return (
            <li key={o.loc}>
              <Link href={`/read/${s}/${v}?word=${w}`} className={styles.occ}>
                <span className="arabic" dir="rtl" lang="ar">
                  {o.before && <span className={styles.ctx}>{o.before} </span>}
                  <mark className={styles.occWord}>{o.word}</mark>
                  {o.after && <span className={styles.ctx}> {o.after}</span>}
                </span>
                <span className="small muted">{s}:{v}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <SourceChip source="qac" label="Occurrences · Quranic Arabic Corpus" />
    </>
  );
}
