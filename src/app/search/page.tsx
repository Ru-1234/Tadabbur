import Link from "next/link";
import type { Metadata } from "next";
import { getAllSurahs, getRootIndex } from "@/lib/morphology/store";
import { spacedRoot } from "@/lib/morphology/describe";
import { KINDS, ROMAN, resolveRoot, searchMorphology, type Kind } from "@/lib/search/morph";
import { getChapters } from "@/lib/quran";
import { SourceChip } from "@/components/SourceChip";
import { Notice } from "@/components/Notice";
import styles from "./search.module.css";

export const metadata: Metadata = { title: "Search" };

type Query = { root?: string; form?: string; kind?: string; surah?: string };

const GROUPS_SHOWN = 30;

export default async function SearchPage({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  return (
    <div className="stack">
      <h1 className="doodle-title">Search the Quran&apos;s vocabulary</h1>
      <RootSearch q={q} />
    </div>
  );
}

/* ---------------- Root and pattern search (Corpus only, no AI) ---------------- */

async function RootSearch({ q }: { q: Query }) {
  const index = await getRootIndex();
  const chapters = await getChapters();
  const kind: Kind = q.kind && q.kind in KINDS ? (q.kind as Kind) : "any";
  const form = Number(q.form) >= 1 && Number(q.form) <= 12 ? Number(q.form) : null;
  const surah = Number(q.surah) >= 1 && Number(q.surah) <= 114 ? Number(q.surah) : null;
  const rootText = (q.root ?? "").slice(0, 20);
  const candidates = rootText ? resolveRoot(rootText, index) : [];
  const asked = Boolean(rootText || form || surah || kind !== "any");

  let body: React.ReactNode = null;
  if (rootText && candidates.length === 0) {
    body = <Notice title="No such root in the Corpus">Check the letters. You can type them in Arabic (ع ل م) or Buckwalter letters (Elm).</Notice>;
  } else if (candidates.length > 1) {
    body = (
      <div className="card">
        <p>Those letters match more than one root. Pick one:</p>
        <div className={styles.examples}>
          {candidates.map((r) => (
            <Link key={r} className="pill" href={searchHref({ ...q, root: r })}>
              <span className="arabic">{spacedRoot(r)}</span>
            </Link>
          ))}
        </div>
      </div>
    );
  } else if (asked && !rootText && !surah && kind === "any") {
    body = <Notice title="Narrow it down a little">A verb form alone matches thousands of words. Add a word type, a root or a surah.</Notice>;
  } else if (asked) {
    body = <Results result={searchMorphology(await getAllSurahs(), { roots: candidates, form, kind, surah })} />;
  }

  return (
    <>
      <section className="card stack">
        <p className="muted" style={{ margin: 0 }}>
          Every result is a word in the Quranic Arabic Corpus, found by its root, verb form and word type. No AI is
          involved.
        </p>
        <form className={styles.form} action="/search" method="get">
          <label className={styles.field}>
            Root letters
            <input name="root" defaultValue={rootText} placeholder="ع ل م" dir="rtl" lang="ar" autoComplete="off" />
          </label>
          <label className={styles.field}>
            Verb form
            <select name="form" defaultValue={form ?? ""}>
              <option value="">Any form</option>
              {ROMAN.slice(1).map((r, i) => (
                <option key={r} value={i + 1}>
                  Form {r}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            Word type
            <select name="kind" defaultValue={kind}>
              {(Object.keys(KINDS) as Kind[]).map((k) => (
                <option key={k} value={k}>
                  {KINDS[k]}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            Surah
            <select name="surah" defaultValue={surah ?? ""}>
              <option value="">Whole Quran</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}. {c.nameSimple}
                </option>
              ))}
            </select>
          </label>
          <button className="btn btn-primary" type="submit">
            Search
          </button>
        </form>
        <div className={`${styles.examples} small`}>
          <span className="muted">Try:</span>
          <Link className="pill" href="/search?root=علم">all words from ع ل م</Link>
          <Link className="pill" href="/search?form=10&kind=verb">every Form X verb</Link>
          <Link className="pill" href="/search?form=4&kind=active-participle">Form IV active participles</Link>
          <Link className="pill" href="/search?kind=imperative&surah=2">commands in Al-Baqarah</Link>
        </div>
      </section>
      {body}
      <SourceChip source="qac" />
    </>
  );
}

function Results({ result }: { result: ReturnType<typeof searchMorphology> }) {
  if (result.total === 0) return <Notice title="No words found">Nothing in the Corpus matches all of these at once.</Notice>;
  return (
    <section className="stack" aria-label="Results">
      <p className={styles.summary}>
        {result.total.toLocaleString()} words in {result.verses.toLocaleString()} verses, in {result.groups.length.toLocaleString()} dictionary
        forms
      </p>
      <div className={styles.groups}>
        {result.groups.slice(0, GROUPS_SHOWN).map((g) => (
          <article key={`${g.lemma}|${g.form}`} className={`card ${styles.group}`}>
            <div className={styles.groupHead}>
              <span className={`arabic ${styles.lemma}`}>{g.lemma}</span>
              <span className="small">
                <strong>{g.count}</strong>× · {g.label}
                {g.form ? ` · Form ${ROMAN[g.form]}` : ""}
              </span>
              {g.root && (
                <Link className="small" href={`/roots/${encodeURIComponent(g.root)}`}>
                  root <bdi className="arabic">{spacedRoot(g.root)}</bdi> →
                </Link>
              )}
            </div>
            <ul className={styles.hits}>
              {g.hits.map((h) => {
                const [s, v, w] = h.loc.split(":");
                return (
                  <li key={h.loc}>
                    <Link className={styles.hit} href={`/read/${s}/${v}?word=${w}`}>
                      <span className="arabic">{h.ar}</span>
                      <span className="small muted">{s}:{v}</span>
                    </Link>
                  </li>
                );
              })}
              {g.count > g.hits.length && <li className="small muted">+{g.count - g.hits.length} more</li>}
            </ul>
          </article>
        ))}
      </div>
      {result.groups.length > GROUPS_SHOWN && (
        <p className="small muted">Showing the {GROUPS_SHOWN} most frequent forms. Add a root, form or surah to narrow the list.</p>
      )}
    </section>
  );
}

function searchHref(q: Query): string {
  const p = new URLSearchParams();
  for (const k of ["root", "form", "kind", "surah"] as const) if (q[k]) p.set(k, q[k]!);
  return `/search?${p}`;
}
