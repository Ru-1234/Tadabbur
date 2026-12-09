import Link from "next/link";
import { notFound } from "next/navigation";
import { getRootGlosses, getRootLemmas } from "@/lib/rootData";
import { groupByGloss } from "@/lib/glossGroups";
import { spacedRoot } from "@/lib/morphology/describe";
import { SourceChip } from "@/components/SourceChip";
import { corpusRootUrl } from "@/lib/text/buckwalter";
import { Sparkle } from "@/components/Sparkle";
import styles from "../roots.module.css";

type Params = { params: Promise<{ root: string }>; searchParams: Promise<{ from?: string }> };

const MAX_LISTED = 12;

function readHref(loc: string) {
  const [s, v, w] = loc.split(":");
  return `/read/${s}/${v}?word=${w}`;
}

export async function generateMetadata({ params }: Params) {
  return { title: `Root ${spacedRoot(decodeURIComponent((await params).root))}` };
}

export default async function RootPage({ params, searchParams }: Params) {
  const root = decodeURIComponent((await params).root);
  const from = (await searchParams).from;
  const lemmas = await getRootLemmas(root);
  if (!lemmas) notFound();
  const total = lemmas.reduce((n, l) => n + l.count, 0);
  const glosses = await getRootGlosses(root, 24, from);
  const groups = glosses ? groupByGloss(glosses.items) : [];

  return (
    <div className="stack">
      {from && (
        <Link href={readHref(from)} className="small tap">
          ← Back to {from.split(":").slice(0, 2).join(":")}
        </Link>
      )}
      <header className={`card ${styles.hero}`}>
        <p className="small muted">Root family</p>
        <h1 className={`arabic ${styles.root}`}>{spacedRoot(root)}</h1>
        <p>
          <strong>{total}</strong> occurrences in the Quran, as <strong>{lemmas.length}</strong>{" "}
          {lemmas.length === 1 ? "word form" : "different word forms"}.
        </p>
        <p className="small muted">
          Counted as words (not segments) whose stem has this root in the Corpus data.{" "}
          <Link href="/roots">How counts are made</Link> ·{" "}
          <a href={corpusRootUrl(root)} target="_blank" rel="noreferrer">
            Compare on corpus.quran.com ↗
          </a>
        </p>
        <p className={styles.reminder}>
          <Sparkle size={14} filled /> These words share root letters. That does not make them mean the same thing:
          each one&apos;s meaning comes from its own form and its context.
        </p>
        <SourceChip source="qac" />
      </header>

      <section className="stack">
        <h2 className="doodle-title">Meanings in context</h2>
        {glosses ? (
          <>
            <p className="muted small">
              How the word-by-word glosses render this root in {glosses.items.length} of its {glosses.total} occurrences,
              sampled across every word form. Grouped by gloss wording only; no meanings are added.
            </p>
            <div className={styles.groups}>
              {groups.map((g) => (
                <div key={g.gloss} className={`card ${styles.group}`}>
                  <p className={styles.groupGloss}>“{g.gloss}”</p>
                  <ul className={styles.occList}>
                    {g.occurrences.map((o) => (
                      <li key={o.loc}>
                        <Link href={readHref(o.loc)} className={`${styles.occ} ${o.loc === from ? styles.current : ""}`}>
                          <span className="arabic">{o.arabic}</span>
                          <span className="small muted">{o.loc.split(":").slice(0, 2).join(":")}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <SourceChip source="word-gloss" />
          </>
        ) : (
          <p className="muted">
            Contextual glosses need the Quran Foundation API. The word forms below come from the bundled Corpus data.
          </p>
        )}
      </section>

      <section className="stack">
        <h2 className="doodle-title">Word forms</h2>
        <div className={styles.lemmas}>
          {lemmas.map((l) => (
            <div key={l.lemma} className={`card ${styles.lemma}`}>
              <div className={styles.lemmaHead}>
                <span className={`arabic ${styles.lemmaAr}`}>{l.lemma}</span>
                <span className="pill">{l.count}×</span>
              </div>
              <p className="small muted">{l.headline}</p>
              <ul className={styles.occList}>
                {l.occurrences.slice(0, MAX_LISTED).map((o) => (
                  <li key={o.loc}>
                    <Link href={readHref(o.loc)} className={`${styles.occ} ${o.loc === from ? styles.current : ""}`}>
                      <span className="arabic">{o.arabic}</span>
                      <span className="small muted">{o.loc.split(":").slice(0, 2).join(":")}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {l.count > MAX_LISTED && <p className="small muted">and {l.count - MAX_LISTED} more</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
