import Link from "next/link";
import { notFound } from "next/navigation";
import { getChapter } from "@/lib/quran";
import styles from "../read.module.css";

export async function generateMetadata({ params }: { params: Promise<{ surah: string }> }) {
  const c = await getChapter(Number((await params).surah));
  return { title: c ? c.nameSimple : "Surah" };
}

export default async function SurahPage({ params }: { params: Promise<{ surah: string }> }) {
  const surah = Number((await params).surah);
  const chapter = await getChapter(surah);
  if (!chapter) notFound();
  return (
    <div className="stack">
      <Link href="/read" className="small tap">
        ← All surahs
      </Link>
      <h1 className="doodle-title">
        {chapter.id}. {chapter.nameSimple}{" "}
        {chapter.nameArabic && <span className="arabic">{chapter.nameArabic}</span>}
      </h1>
      <p className="muted">{chapter.versesCount} ayat. Choose one to study.</p>
      {chapter.startPage && (
        <p>
          <Link className="btn" href={`/mushaf/${chapter.startPage}`}>
            Read in the Mushaf from page {chapter.startPage}
          </Link>
        </p>
      )}
      <ol className={styles.verses}>
        {Array.from({ length: chapter.versesCount }, (_, i) => i + 1).map((v) => (
          <li key={v}>
            <Link href={`/read/${surah}/${v}`} className={styles.verseLink} aria-label={`Ayah ${surah}:${v}`}>
              {v}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
