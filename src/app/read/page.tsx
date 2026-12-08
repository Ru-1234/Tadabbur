import Link from "next/link";
import type { Metadata } from "next";
import { getChapters } from "@/lib/quran";
import { getDataMode, surahAvailable } from "@/lib/qf/config";
import styles from "./read.module.css";

export const metadata: Metadata = { title: "Read" };

export default async function ReadIndex() {
  const chapters = await getChapters();
  const mode = getDataMode();
  return (
    <div className="stack">
      <h1 className="doodle-title">Choose a surah</h1>
      <p className="muted">Pick a surah, then an ayah to study word by word.</p>
      {mode.kind === "live" && mode.config.env === "prelive" && (
        <p className="small muted">Prelive API: only Al-Fatihah and Al-Baqarah are available.</p>
      )}
      <ol className={styles.grid}>
        {chapters.map((c) => {
          const available = surahAvailable(mode, c.id);
          return (
            <li key={c.id}>
              <Link href={`/read/${c.id}`} className={`card ${styles.surah} ${available ? "" : styles.disabled}`}>
                <span className={styles.no}>{c.id}</span>
                <span className={styles.names}>
                  <strong>{c.nameSimple}</strong>
                  {c.translatedName && <span className="small muted">{c.translatedName}</span>}
                </span>
                {c.nameArabic && <span className={`arabic ${styles.ar}`}>{c.nameArabic}</span>}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
