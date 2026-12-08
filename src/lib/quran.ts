import "server-only";
import { cache } from "react";
import { getDataMode, surahAvailable } from "./qf/config";
import { fetchChapters, fetchVerse, QfError } from "./qf/client";
import { normalizeVerse } from "./qf/normalize";
import type { ChapterInfo, VerseText } from "./qf/types";
import { getVerseCounts, getVerseMorphology } from "./morphology/store";

export type VerseResult =
  | { ok: true; verse: VerseText }
  | { ok: false; reason: "unconfigured" | "unavailable" | "not-found" | "error"; message: string };

/** Fetches a verse's text, translation and word glosses from the configured source. */
export const getVerse = cache(async (surah: number, verse: number): Promise<VerseResult> => {
  const counts = await getVerseCounts();
  if (!counts[surah - 1] || verse < 1 || verse > counts[surah - 1]) {
    return { ok: false, reason: "not-found", message: `${surah}:${verse} is not a verse of the Quran.` };
  }
  const mode = getDataMode();
  if (mode.kind === "unconfigured") {
    return { ok: false, reason: "unconfigured", message: "Quran Foundation API credentials are not set." };
  }
  if (mode.kind === "mock") return { ok: true, verse: await mockVerse(surah, verse) };
  if (!surahAvailable(mode, surah)) {
    return {
      ok: false,
      reason: "unavailable",
      message: "The Quran Foundation prelive environment only includes Al-Fatihah and Al-Baqarah. Switch QF_ENV to production for all surahs.",
    };
  }
  try {
    const raw = await fetchVerse(mode.config, `${surah}:${verse}`);
    return { ok: true, verse: normalizeVerse(raw, `Translation #${mode.config.translationId}`) };
  } catch (err) {
    const message = err instanceof QfError ? err.message : "Could not reach the Quran Foundation API.";
    return { ok: false, reason: "error", message };
  }
});

/**
 * Mock mode, for UI work without credentials: Arabic comes from the bundled Quranic Arabic Corpus
 * data; there is no translation or gloss, and the UI says so instead of inventing one.
 */
async function mockVerse(surah: number, verse: number): Promise<VerseText> {
  const words = await getVerseMorphology(surah, verse);
  return {
    key: `${surah}:${verse}`,
    surah,
    verse,
    arabic: words.map((w) => w.ar).join(" "),
    translation: null,
    words: words.map((w) => ({ position: w.w, arabic: w.ar, gloss: null, transliteration: null })),
    origin: "mock",
  };
}

export const getChapters = cache(async (): Promise<ChapterInfo[]> => {
  const counts = await getVerseCounts();
  const fallback = counts.map((n, i) => ({
    id: i + 1,
    nameSimple: `Surah ${i + 1}`,
    nameArabic: null,
    translatedName: null,
    versesCount: n,
  }));
  const mode = getDataMode();
  if (mode.kind !== "live") return fallback;
  try {
    const chapters = await fetchChapters(mode.config);
    return fallback.map((f) => {
      const c = chapters.find((x) => x.id === f.id);
      return c
        ? { id: c.id, nameSimple: c.name_simple, nameArabic: c.name_arabic, translatedName: c.translated_name?.name ?? null, versesCount: f.versesCount }
        : f;
    });
  } catch {
    return fallback;
  }
});

export async function getChapter(id: number): Promise<ChapterInfo | undefined> {
  return (await getChapters()).find((c) => c.id === id);
}
