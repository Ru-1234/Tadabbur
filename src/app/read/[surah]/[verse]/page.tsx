import Link from "next/link";
import { notFound } from "next/navigation";
import { getChapter, getVerse } from "@/lib/quran";
import { getVerseMorphology } from "@/lib/morphology/store";
import { alignVerse } from "@/lib/align";
import { SetupNotice, Notice } from "@/components/Notice";
import { VerseStudy } from "@/components/verse/VerseStudy";

type Params = { params: Promise<{ surah: string; verse: string }>; searchParams: Promise<{ word?: string; mode?: string }> };

export async function generateMetadata({ params }: Params) {
  const { surah, verse } = await params;
  return { title: `Ayah ${surah}:${verse}` };
}

export default async function VersePage({ params, searchParams }: Params) {
  const surah = Number((await params).surah);
  const verse = Number((await params).verse);
  const query = await searchParams;
  const focusWord = Number(query.word) || null;
  const initialMode = query.mode === "practice" || query.mode === "reflect" ? query.mode : "study";
  const chapter = await getChapter(surah);
  if (!chapter || !Number.isInteger(verse) || verse < 1 || verse > chapter.versesCount) notFound();

  const result = await getVerse(surah, verse);
  const prev = verse > 1 ? `/read/${surah}/${verse - 1}` : null;
  const next = verse < chapter.versesCount ? `/read/${surah}/${verse + 1}` : null;

  const header = (
    <nav aria-label="Verse navigation" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
      <Link href={`/read/${surah}`} className="small tap">
        ← {chapter.nameSimple}
      </Link>
      <span style={{ display: "flex", gap: "0.5rem" }}>
        {prev && <Link className="btn btn-ghost" href={prev}>‹ {surah}:{verse - 1}</Link>}
        {next && <Link className="btn btn-ghost" href={next}>{surah}:{verse + 1} ›</Link>}
      </span>
    </nav>
  );

  if (!result.ok) {
    return (
      <div className="stack">
        {header}
        {result.reason === "unconfigured" ? <SetupNotice /> : <Notice title="This ayah could not be loaded">{result.message}</Notice>}
      </div>
    );
  }

  const words = alignVerse(result.verse, await getVerseMorphology(surah, verse));
  return (
    <div className="stack">
      {header}
      <VerseStudy
        verse={result.verse}
        words={words}
        chapterName={chapter.nameSimple}
        initialWord={focusWord}
        initialMode={initialMode}
      />
    </div>
  );
}
