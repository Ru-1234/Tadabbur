import Link from "next/link";
import type { Metadata } from "next";
import { getAllSurahs, getRootIndex } from "@/lib/morphology/store";
import { spacedRoot } from "@/lib/morphology/describe";
import { KINDS, ROMAN, resolveRoot, searchMorphology, type Kind } from "@/lib/search/morph";
import { fuzzyRoots, type RootMatch } from "@/lib/search/fuzzy";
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
  const exact = rootText ? resolveRoot(rootText, index) : [];
  // Not an exact root? Try everyday spellings ("ilm", "sabr") and dictionary forms ("rahman", "العلماء").
  const fuzzy = rootText && exact.length === 0 ? fuzzyRoots(rootText, index, 12) : [];
  const candidates = exact.length ? exact : fuzzy.length ? [fuzzy[0].root] : [];
  const asked = Boolean(rootText || form || surah || kind !== "any");

  let body: React.ReactNode = null;
  if (rootText && candidates.length === 0) {
    body = (
      <Notice title="No root found for that spelling">
        Try another spelling, or type the root letters in Arabic (<bdi>ع ل م</bdi>). Everyday spellings like ilm, sabr or rahma
        work too.
      </Notice>
    );
  } else if (exact.length > 1) {
    body = (
      <div className="card">
        <p>Those letters match more than one root. Pick one:</p>
        <div className={styles.examples}>
          {exact.map((r) => (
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
    body = (
      <>
        {fuzzy.length > 0 && <DidYouMean typed={rootText} matches={fuzzy} q={q} />}
        <Results result={searchMorphology(await getAllSurahs(), { roots: candidates, form, kind, surah })} pin={fuzzy[0]?.via ?? null} />
      </>
    );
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
            Root or word
            <input name="root" defaultValue={rootText} placeholder="ع ل م · ilm · sabr" dir="auto" className={styles.rootInput} autoComplete="off" />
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

function Results({ result, pin = null }: { result: ReturnType<typeof searchMorphology>; pin?: string | null }) {
  // The dictionary form that matched the typed word goes first; the rest keep their frequency order.
  const groups = pin ? [...result.groups].sort((a, b) => Number(b.lemma === pin) - Number(a.lemma === pin)) : result.groups;
  if (result.total === 0) return <Notice title="No words found">Nothing in the Corpus matches all of these at once.</Notice>;
  return (
    <section className="stack" aria-label="Results">
      <p className={styles.summary}>
        {result.total.toLocaleString()} words in {result.verses.toLocaleString()} verses, in {result.groups.length.toLocaleString()} dictionary
        forms
      </p>
      <div className={styles.groups}>
        {groups.slice(0, GROUPS_SHOWN).map((g) => (
          <article key={`${g.lemma}|${g.form}`} className={`card ${styles.group} ${g.lemma === pin ? styles.pinned : ""}`}>
            <div className={styles.groupHead}>
              <span className={`arabic ${styles.lemma}`}>{g.lemma}</span>
              {g.lemma === pin && <span className="pill small">Matches what you typed</span>}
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

function MatchChip({ m, q }: { m: RootMatch; q: Query }) {
  return (
    <Link className={styles.alt} href={searchHref({ ...q, root: m.root })}>
      <bdi className="arabic">{spacedRoot(m.root)}</bdi>
      <span className="small muted">
        {m.count}×{m.via ? <> · as <bdi className="arabic">{m.via}</bdi></> : null}
      </span>
    </Link>
  );
}

/** Shown when the typed text was not an exact root: the best guess first, then the other candidates. */
function DidYouMean({ typed, matches, q }: { typed: string; matches: RootMatch[]; q: Query }) {
  const [best, ...rest] = matches;
  const same = rest.filter((m) => m.cost === 0);
  const close = rest.filter((m) => m.cost > 0);
  return (
    <section className={`card ${styles.didYouMean}`} aria-label="Matching roots">
      <p style={{ margin: 0 }}>
        No root is spelled exactly &ldquo;{typed}&rdquo;. Showing the best match:{" "}
        <Link href={`/roots/${encodeURIComponent(best.root)}`} className={styles.best}>
          <bdi className="arabic">{spacedRoot(best.root)}</bdi>
        </Link>{" "}
        <span className="small muted">
          ({best.count} words{best.via ? <>, matched through <bdi className="arabic">{best.via}</bdi></> : null})
        </span>
      </p>
      {same.length > 0 && (
        <div className={styles.examples}>
          <span className="small">Also spelled this way:</span>
          {same.map((m) => (
            <MatchChip key={m.root} m={m} q={q} />
          ))}
        </div>
      )}
      {close.length > 0 && (
        <div className={styles.examples}>
          <span className="small muted">Close spellings:</span>
          {close.map((m) => (
            <MatchChip key={m.root} m={m} q={q} />
          ))}
        </div>
      )}
    </section>
  );
}

function searchHref(q: Query): string {
  const p = new URLSearchParams();
  for (const k of ["root", "form", "kind", "surah"] as const) if (q[k]) p.set(k, q[k]!);
  return `/search?${p}`;
}
