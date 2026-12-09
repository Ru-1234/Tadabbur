import "server-only";
import { cache } from "react";
import { getDataMode, surahAvailable } from "./qf/config";
import { fetchAyahTranslation, fetchChapters, fetchFirstVerseOf, fetchPageVerses, fetchTranslationResources, fetchVerse, QfError } from "./qf/client";
import { stripTranslationHtml } from "./qf/normalize";
import type { QfConfig } from "./qf/config";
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
    const text = normalizeVerse(raw, `Translation #${mode.config.translationId}`);
    if (!text.translation) text.translation = await fallbackTranslation(mode.config, text.key);
    return { ok: true, verse: text };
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
    startPage: null as number | null,
    bismillahPre: i + 1 !== 1 && i + 1 !== 9,
  }));
  const mode = getDataMode();
  if (mode.kind !== "live") return fallback;
  try {
    const chapters = await fetchChapters(mode.config);
    return fallback.map((f) => {
      const c = chapters.find((x) => x.id === f.id);
      return c
        ? {
            id: c.id,
            nameSimple: c.name_simple,
            nameArabic: c.name_arabic,
            translatedName: c.translated_name?.name ?? null,
            versesCount: f.versesCount,
            startPage: c.pages?.[0] ?? null,
            bismillahPre: c.bismillah_pre ?? f.bismillahPre,
          }
        : f;
    });
  } catch {
    return fallback;
  }
});

export async function getChapter(id: number): Promise<ChapterInfo | undefined> {
  return (await getChapters()).find((c) => c.id === id);
}

/** Picks the configured translation if the API lists it, otherwise the first English one. */
export const pickTranslationId = cache(async (config: QfConfig): Promise<{ id: number; name: string } | null> => {
  const list = await fetchTranslationResources(config);
  const chosen =
    list.find((t) => t.id === config.translationId) ?? list.find((t) => t.language_name?.toLowerCase() === "english") ?? list[0];
  return chosen ? { id: chosen.id, name: chosen.author_name ? `${chosen.name}` : chosen.name } : null;
});

/**
 * Some API setups return verses without the requested translation. Ask the translation endpoint
 * directly, with a translation the API actually lists. Returns null rather than guessing.
 */
async function fallbackTranslation(config: QfConfig, key: string): Promise<VerseText["translation"]> {
  try {
    const pick = await pickTranslationId(config);
    if (!pick) return null;
    const t = await fetchAyahTranslation(config, pick.id, key);
    return t?.text ? { text: stripTranslationHtml(t.text), resourceName: t.resource_name ?? pick.name, resourceId: pick.id } : null;
  } catch {
    return null;
  }
}

export const MUSHAF_PAGES = 604;

export interface MushafAyah {
  surah: number;
  verse: number;
  text: string;
  ruku: number | null;
}

export const JUZ_COUNT = 30;
export const RUKU_COUNT = 558;

export type PageResult =
  | { ok: true; page: number; juz: number | null; ayat: MushafAyah[]; basmala: string | null }
  | { ok: false; reason: "unconfigured" | "mock" | "error"; message: string };

/** One mushaf page of Quran text from the Quran Foundation API. The basmala comes from 1:1 of the same source. */
export const getMushafPage = cache(async (page: number): Promise<PageResult> => {
  const mode = getDataMode();
  if (mode.kind === "unconfigured") return { ok: false, reason: "unconfigured", message: "Quran Foundation API credentials are not set." };
  if (mode.kind === "mock") return { ok: false, reason: "mock", message: "The Mushaf view needs the Quran Foundation API: mock mode has no page layout." };
  try {
    const verses = await fetchPageVerses(mode.config, page);
    if (!verses.length) {
      const hint = mode.config.env === "prelive" ? " The prelive API only covers Al-Fatihah and Al-Baqarah (pages 1 to 49)." : "";
      return { ok: false, reason: "error", message: `No verses were returned for page ${page}.${hint}` };
    }
    const ayat = verses.map((v) => {
      const [surah, verse] = v.verse_key.split(":").map(Number);
      return { surah, verse, text: v.text_uthmani ?? "", ruku: v.ruku_number ?? null };
    });
    const needsBasmala = ayat.some((a) => a.verse === 1 && a.surah !== 1 && a.surah !== 9);
    let basmala: string | null = null;
    if (needsBasmala) {
      const first = await fetchVerse(mode.config, "1:1");
      basmala = first.text_uthmani ?? null;
    }
    return { ok: true, page, juz: verses[0].juz_number ?? null, ayat, basmala };
  } catch (err) {
    return { ok: false, reason: "error", message: err instanceof QfError ? err.message : "Could not reach the Quran Foundation API." };
  }
});

/** Where a juz (parah) or ruku starts: its mushaf page and first ayah. */
export async function locateDivision(kind: "juz" | "ruku", n: number): Promise<{ page: number; verseKey: string } | { error: string }> {
  const mode = getDataMode();
  if (mode.kind !== "live") return { error: "Finding a parah or ruku needs the Quran Foundation API." };
  try {
    const v = await fetchFirstVerseOf(mode.config, kind, n);
    if (!v?.page_number) return { error: `No ayat were returned for ${kind} ${n}.` };
    return { page: v.page_number, verseKey: v.verse_key };
  } catch (err) {
    return { error: err instanceof QfError ? err.message : "Could not reach the Quran Foundation API." };
  }
}
