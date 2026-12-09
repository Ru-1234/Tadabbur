import type { Metadata } from "next";
import { SOURCES, TIER_LABEL, type SourceId } from "@/lib/sources";
import { SourceChip } from "@/components/SourceChip";
import styles from "./sources.module.css";

export const metadata: Metadata = { title: "Sources" };

const ORDER: SourceId[] = ["quran-text", "translation", "word-gloss", "qac", "team"];

const NOT_DONE = [
  "Generate meanings, roots, translations or tafsir with AI.",
  "Suggest verses for moods, problems or life situations.",
  "Give religious rulings or personal advice.",
  "Read, analyse or upload your reflections.",
  "Store Quran Foundation content in its code repository.",
];

export default function SourcesPage() {
  return (
    <div className="stack">
      <h1 className="doodle-title">Where every fact comes from</h1>
      <p className={styles.lead}>
        Every piece of information in Tadabbur carries a small label. Tap it to see who stands behind it, how sure it
        is, and its licence. Each kind of source keeps one colour everywhere.
      </p>

      <div className={styles.tiers}>
        {ORDER.map((id) => {
          const s = SOURCES[id];
          return (
            <section key={id} className={`card ${styles.tier}`}>
              <p className={styles.tierName}>{TIER_LABEL[s.tier]}</p>
              <h2>{s.title}</h2>
              <p>{s.description}</p>
              {s.caveat && <p className={styles.caveat}>{s.caveat}</p>}
              <p className="small muted">{s.licence}</p>
              <div className={styles.row}>
                <SourceChip source={id} />
                {s.url.startsWith("http") && (
                  <a className="small" href={s.url} target="_blank" rel="noreferrer">
                    {new URL(s.url).hostname} ↗
                  </a>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <details className="more">
        <summary>What Tadabbur deliberately does not do</summary>
        <ul>
          {NOT_DONE.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p className="small muted">
          Tadabbur has not been reviewed by a scholar. It only arranges and links material from the sources above, and
          translates grammar tags into plain English.
        </p>
      </details>

      <details className="more">
        <summary>Your privacy</summary>
        <p>
          Studied words, practice history and reflections are stored in your browser&apos;s local storage. The server
          only receives verse references (for example <code>2:153</code>) to fetch public content. There is no account,
          no analytics and no AI processing of what you write.
        </p>
      </details>
    </div>
  );
}
