import Link from "next/link";
import type { Metadata } from "next";
import { getAllSurahs, getRootIndex } from "@/lib/morphology/store";
import { spacedRoot } from "@/lib/morphology/describe";
import { KINDS, ROMAN, resolveRoot, searchMorphology, type Kind } from "@/lib/search/morph";
import { fuzzyRoots, type RootMatch } from "@/lib/search/fuzzy";
import { topicRoots, type TopicMatch } from "@/lib/search/topics";
import { redirect } from "next/navigation";
import { getChapters } from "@/lib/quran";
import { getVerseCounts } from "@/lib/morphology/store";
import { getDataMode } from "@/lib/qf/config";
import { qfSearch, type SearchResult } from "@/lib/qf/client";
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
  // An ayah reference ("2:153", "2 153") or a surah number goes straight to the reader.
  const ref = /^\s*(\d{1,3})(?:\s*[:.\s]\s*(\d{1,3}))?\s*$/.exec(rootText);
  if (ref) {
    const counts = await getVerseCounts();
    const [s, v] = [Number(ref[1]), ref[2] ? Number(ref[2]) : null];
    if (counts[s - 1] && (v === null || (v >= 1 && v <= counts[s - 1]))) redirect(v ? `/read/${s}/${v}` : `/read/${s}`);
  }
  const surahHits = rootText.length >= 3 ? matchSurahs(rootText, chapters) : [];
  const latin = /^[\sA-Za-z'’-]+$/.test(rootText) && rootText.replace(/[^A-Za-z]/g, "").length >= 3;
  const mode = getDataMode();
  const english: SearchResult | null = latin && mode.kind === "live" ? await qfSearch(mode.config, rootText) : null;

  const exact = rootText ? resolveRoot(rootText, index) : [];
  // English words first ("patience", "hell"): the topic index points them to roots. Only if no English word is
  // recognised is Latin text read as an Arabic spelling ("ilm", "sabr"); otherwise spelling guesses go below.
  const topics: TopicMatch[] = latin ? topicRoots(rootText) : [];
  const topicRootList = [...new Set(topics.flatMap((t) => t.roots))].filter((r) => index[r]).slice(0, 4);
  const fuzzyOnly = rootText && exact.length === 0 ? fuzzyRoots(rootText, index, 12) : [];
  // When English words were recognised, a Buckwalter reading of the same letters is only a spelling guess.
  const fuzzy: RootMatch[] =
    topicRootList.length && exact.length
      ? [...exact.map((r) => ({ root: r, cost: 0, count: index[r].count, via: null })), ...fuzzyOnly]
      : fuzzyOnly;
  const candidates = topicRootList.length ? topicRootList : exact.length ? exact : fuzzy.length ? [fuzzy[0].root] : [];
  const asked = Boolean(rootText || form || surah || kind !== "any");

  let body: React.ReactNode = null;
  if (rootText && candidates.length === 0 && (surahHits.length || (english?.ok && english.verses.length))) {
    body = null;
  } else if (rootText && candidates.length === 0) {
    body = (
      <Notice title="No root found for that spelling">
        Try another word or spelling, or type the root letters in Arabic (<bdi>ع ل م</bdi>). English words like patience or
        mercy, and everyday spellings like ilm, sabr or rahma, work too.
      </Notice>
    );
  } else if (exact.length > 1 && !topicRootList.length) {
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
        {topicRootList.length > 0 && <TopicBanner topics={topics} roots={topicRootList} />}
        {topicRootList.length === 0 && fuzzy.length > 0 && <DidYouMean typed={rootText} matches={fuzzy} q={q} />}
        <Results
          result={searchMorphology(await getAllSurahs(), { roots: candidates, form, kind, surah })}
          pin={topicRootList.length ? null : fuzzy[0]?.via ?? null}
        />
        {topicRootList.length > 0 && fuzzy.length > 0 && <SpellingGuesses typed={rootText} matches={fuzzy} q={q} />}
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
            Root, word, meaning or ayah
            <input name="root" defaultValue={rootText} placeholder="ع ل م · ilm · patience · 2:153" dir="auto" className={styles.rootInput} autoComplete="off" />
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
      {surahHits.length > 0 && (
        <section className={`card ${styles.didYouMean}`} aria-label="Surahs">
          <div className={styles.examples}>
            <span className="small">Surahs:</span>
            {surahHits.map((c) => (
              <Link key={c.id} className="pill" href={`/read/${c.id}`}>
                {c.id}. {c.nameSimple}
                {c.translatedName ? ` · ${c.translatedName}` : ""}
              </Link>
            ))}
          </div>
        </section>
      )}
      {body}
      {english && (english.ok || candidates.length === 0) && <EnglishResults query={rootText} result={english} />}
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
                <Link className="small tap" href={`/roots/${encodeURIComponent(g.root)}`}>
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
        Read as an Arabic spelling, &ldquo;{typed}&rdquo; is closest to{" "}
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

type Chapter = Awaited<ReturnType<typeof getChapters>>[number];

const simplify = (t: string) => t.toLowerCase().replace(/^(al|an|ar|as|at|ad|az|ash|ad)[-\s]/, "").replace(/[^a-z]/g, "");

/** Surahs whose English or transliterated name contains the typed text ("baqara", "cow", "yasin"). */
function matchSurahs(text: string, chapters: Chapter[]): Chapter[] {
  const q = simplify(text);
  if (q.length < 3) return [];
  return chapters
    .filter((c) => !c.nameSimple.startsWith("Surah ") && [c.nameSimple, c.translatedName ?? ""].some((n) => simplify(n).includes(q) || n.toLowerCase().includes(text.toLowerCase())))
    .slice(0, 5);
}

/** Ayahs whose translation matches an English word, from the Quran Foundation Search API (live, not stored). */
function EnglishResults({ query, result }: { query: string; result: SearchResult }) {
  if (!result.ok) {
    return (
      <p className="small muted">
        Full-text search of translations is off: it needs the <code>search</code> scope on the Quran Foundation app. The
        topic index and root search still work.
      </p>
    );
  }
  if (result.verses.length === 0) return null;
  return (
    <section className="card stack" aria-label="Ayahs by meaning">
      <p style={{ margin: 0 }}>
        <strong>Ayahs whose translation mentions &ldquo;{query}&rdquo;</strong>
      </p>
      <ul className={styles.english}>
        {result.verses.map((v) => {
          const [s, a] = v.key.split(":");
          return (
            <li key={v.key}>
              <Link href={`/read/${s}/${a}`} className={styles.hit}>
                <strong>{v.key}</strong>
              </Link>{" "}
              <span className="small">{v.text}</span>
            </li>
          );
        })}
      </ul>
      <SourceChip source="translation" label="Translation search · Quran Foundation" />
    </section>
  );
}

/** Shown when English words were recognised: which roots they point to, and where that mapping comes from. */
function TopicBanner({ topics, roots }: { topics: TopicMatch[]; roots: string[] }) {
  return (
    <section className={`card ${styles.didYouMean}`} aria-label="Roots for these English words">
      <p style={{ margin: 0 }}>
        {topics.map((t, i) => (
          <span key={t.word}>
            {i > 0 && " · "}
            <strong>{t.word}</strong> →{" "}
            {t.roots.filter((r) => roots.includes(r)).map((r) => (
              <Link key={r} href={`/roots/${encodeURIComponent(r)}`} className={styles.best} style={{ marginInline: "0.15rem" }}>
                <bdi className="arabic">{spacedRoot(r)}</bdi>
              </Link>
            ))}
          </span>
        ))}
      </p>
      <p className="small muted" style={{ margin: 0 }}>
        From Tadabbur&apos;s English topic index, a hand-made list pointing common English words to Quranic roots. It is a
        signpost, not a translation: open a root to see how each word is glossed in context.
      </p>
      <div className={styles.examples}>
        <SourceChip source="team" label="English topic index · Tadabbur team" />
      </div>
    </section>
  );
}

/** Spelling guesses for text that was also recognised as English: shown below, clearly labelled. */
function SpellingGuesses({ typed, matches, q }: { typed: string; matches: RootMatch[]; q: Query }) {
  return (
    <section className={`card ${styles.didYouMean}`} aria-label="Spelling guesses">
      <div className={styles.examples}>
        <span className="small muted">
          Spelling guesses, if you meant &ldquo;{typed}&rdquo; as Arabic written in English letters:
        </span>
        {matches.slice(0, 6).map((m) => (
          <MatchChip key={m.root} m={m} q={q} />
        ))}
      </div>
    </section>
  );
}

function searchHref(q: Query): string {
  const p = new URLSearchParams();
  for (const k of ["root", "form", "kind", "surah"] as const) if (q[k]) p.set(k, q[k]!);
  return `/search?${p}`;
}
