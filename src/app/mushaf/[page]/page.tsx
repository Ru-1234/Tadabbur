import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { getChapters, getMushafPage, MUSHAF_PAGES } from "@/lib/quran";
import { arabicDigits } from "@/lib/text/numerals";
import { SetupNotice, Notice } from "@/components/Notice";
import { SourceChip } from "@/components/SourceChip";
import { DoodleStar } from "@/components/Sparkle";
import { PageJump } from "./PageJump";
import styles from "../mushaf.module.css";

type Params = { params: Promise<{ page: string }> };

export async function generateMetadata({ params }: Params) {
  return { title: `Mushaf page ${(await params).page}` };
}

export default async function MushafPage({ params }: Params) {
  const page = Number((await params).page);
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

  const name = (s: number) => chapters.find((c) => c.id === s);

  return (
    <div className="stack">
      {nav}
      <article className={styles.paper} aria-label={`Mushaf page ${page}`}>
        <DoodleStar size={22} className={`${styles.corner} ${styles.cornerTR}`} />
        <DoodleStar size={22} className={`${styles.corner} ${styles.cornerBL}`} />
        <div className={`arabic ${styles.text}`} dir="rtl" lang="ar">
          {result.ayat.map((a) => {
            const ch = name(a.surah);
            return (
              <Fragment key={`${a.surah}:${a.verse}`}>
                {a.verse === 1 && (
                  <span className={styles.surahHead}>
                    <span className={styles.surahBand}>
                      <span className={styles.surahAr}>{ch?.nameArabic ?? `سورة ${arabicDigits(a.surah)}`}</span>
                      <span className={styles.surahEn} dir="ltr">
                        {a.surah}. {ch?.nameSimple}
                      </span>
                    </span>
                    {result.basmala && a.surah !== 1 && a.surah !== 9 && <span className={styles.basmala}>{result.basmala}</span>}
                  </span>
                )}
                <Link href={`/read/${a.surah}/${a.verse}`} className={styles.ayah} title={`Study ${a.surah}:${a.verse}`}>
                  {a.text}
                  <span className={styles.marker} aria-label={`Ayah ${a.verse}`}>
                    {arabicDigits(a.verse)}
                  </span>
                </Link>{" "}
              </Fragment>
            );
          })}
        </div>
      </article>
      <div className={styles.footer}>
        <SourceChip source="quran-text" />
        <span className="small muted">Tap any ayah to study it word by word.</span>
        <PageJump page={page} max={MUSHAF_PAGES} />
      </div>
      {nav}
    </div>
  );
}
