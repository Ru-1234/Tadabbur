import Link from "next/link";
import { Fragment } from "react";
import type { PageResult } from "@/lib/quran";
import type { ChapterInfo } from "@/lib/qf/types";
import { arabicDigits } from "@/lib/text/numerals";
import { DoodleStar } from "@/components/Sparkle";
import styles from "@/app/mushaf/mushaf.module.css";

type Props = { result: Extract<PageResult, { ok: true }>; chapters: ChapterInfo[]; highlight?: string | null };

/** One mushaf page: ayat flowing together with ayah markers, surah bands and the basmala. */
export function MushafSheet({ result, chapters, highlight }: Props) {
  const name = (s: number) => chapters.find((c) => c.id === s);
  return (
    <article className={styles.paper} aria-label={`Mushaf page ${result.page}`}>
      <DoodleStar size={22} className={`${styles.corner} ${styles.cornerTR}`} />
      <DoodleStar size={22} className={`${styles.corner} ${styles.cornerBL}`} />
      <div className={`arabic ${styles.text}`} dir="rtl" lang="ar">
        {result.ayat.map((a) => {
          const ch = name(a.surah);
          const key = `${a.surah}:${a.verse}`;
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
              <Link href={`/read/${a.surah}/${a.verse}`} className={`${styles.ayah} ${highlight === key ? styles.highlight : ""}`} title={`Study ${key}`}>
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
  );
}
