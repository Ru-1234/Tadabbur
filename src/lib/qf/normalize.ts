import type { QfVerse, VerseText } from "./types";

/** Translation text may contain footnote markup such as <sup foot_note=123>1</sup>. Keep plain text only. */
export function stripTranslationHtml(html: string): string {
  return html
    .replace(/<sup[^>]*>.*?<\/sup>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeVerse(v: QfVerse, fallbackTranslationName: string): VerseText {
  const [surah, verse] = v.verse_key.split(":").map(Number);
  const words = (v.words ?? [])
    .filter((w) => w.char_type_name === "word")
    .map((w) => ({
      position: w.position,
      arabic: w.text_uthmani ?? "",
      gloss: w.translation?.text?.trim() || null,
      transliteration: w.transliteration?.text?.trim() || null,
    }));
  const t = v.translations?.[0];
  return {
    key: v.verse_key,
    surah,
    verse,
    arabic: v.text_uthmani ?? words.map((w) => w.arabic).join(" "),
    translation: t
      ? { text: stripTranslationHtml(t.text), resourceName: t.resource_name ?? fallbackTranslationName, resourceId: t.resource_id }
      : null,
    words,
    origin: "quran-foundation",
  };
}
