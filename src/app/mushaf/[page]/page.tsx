import Link from "next/link";
import { notFound } from "next/navigation";
import { getChapters, getMushafPage, JUZ_COUNT, MUSHAF_PAGES, RUKU_COUNT } from "@/lib/quran";
import { SetupNotice, Notice } from "@/components/Notice";
import { SourceChip } from "@/components/SourceChip";
import { MushafSheet } from "@/components/mushaf/MushafSheet";
import { MushafControls } from "@/components/mushaf/MushafControls";
import styles from "../mushaf.module.css";

type Params = { params: Promise<{ page: string }>; searchParams: Promise<{ ayah?: string }> };

export async function generateMetadata({ params }: Params) {
  return { title: `Mushaf page ${(await params).page}` };
}

export default async function MushafPage({ params, searchParams }: Params) {
  const page = Number((await params).page);
  const highlight = (await searchParams).ayah ?? null;
  if (!Number.isInteger(page) || page < 1 || page > MUSHAF_PAGES) notFound();
  const [result, chapters] = await Promise.all([getMushafPage(page), getChapters()]);

  // In a right-to-left book the next page is on the left.
  const nav = (
    <nav className={styles.nav} aria-label="Mushaf pages">
      {page < MUSHAF_PAGES ? (
        <Link className="btn" href={`/mushaf/${page + 1}`} rel="next">
          ‹ Next<span className={styles.wide}> page</span>
        </Link>
      ) : (
        <span />
      )}
      <span className={styles.pageNo}>
        Page {page} <span className="muted">/ {MUSHAF_PAGES}</span>
        {result.ok && result.juz && <span className={styles.juz}>Juz {result.juz}</span>}
      </span>
      {page > 1 ? (
        <Link className="btn" href={`/mushaf/${page - 1}`} rel="prev">
          Previous<span className={styles.wide}> page</span> ›
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );

  if (!result.ok) {
    return (
      <div className="stack">
        {nav}
        {result.reason === "unconfigured" ? <SetupNotice /> : <Notice title="This page could not be loaded">{result.message}</Notice>}
      </div>
    );
  }

  return (
    <div className="stack">
      {nav}
      <MushafControls
        page={page}
        firstVerseKey={result.ayat[0] ? `${result.ayat[0].surah}:${result.ayat[0].verse}` : null}
        rukus={[...new Set(result.ayat.map((a) => a.ruku).filter((r): r is number => r !== null))]}
        juz={result.juz}
        maxPage={MUSHAF_PAGES}
        juzCount={JUZ_COUNT}
        rukuCount={RUKU_COUNT}
      />
      <MushafSheet result={result} chapters={chapters} highlight={highlight} />
      <div className={styles.footer}>
        <SourceChip source="quran-text" />
        <span className="small muted">Tap any ayah to study it word by word.</span>
      </div>
      {nav}
    </div>
  );
}
