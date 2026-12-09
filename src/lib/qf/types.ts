/** A word as returned by the Quran Foundation Content API (only the fields Tadabbur uses). */
export interface QfWord {
  position: number;
  char_type_name: string; // "word" | "end" | ...
  text_uthmani?: string;
  translation?: { text: string | null; language_name?: string };
  transliteration?: { text: string | null; language_name?: string };
}

export interface QfTranslation {
  resource_id: number;
  resource_name?: string;
  text: string;
}

export interface QfVerse {
  verse_key: string;
  page_number?: number;
  juz_number?: number;
  ruku_number?: number;
  verse_number: number;
  text_uthmani?: string;
  words?: QfWord[];
  translations?: QfTranslation[];
}

export interface QfChapter {
  id: number;
  bismillah_pre?: boolean;
  pages?: number[];
  name_simple: string;
  name_arabic: string;
  verses_count: number;
  translated_name?: { name: string };
}

/** Normalised verse data used by the UI. `null` fields mean "no sourced data available". */
export interface VerseText {
  key: string;
  surah: number;
  verse: number;
  arabic: string;
  translation: { text: string; resourceName: string; resourceId: number } | null;
  words: { position: number; arabic: string; gloss: string | null; transliteration: string | null }[];
  /** Where the content came from: the live API, or mock mode (bundled QAC Arabic, no translation). */
  origin: "quran-foundation" | "mock";
}

export interface ChapterInfo {
  id: number;
  nameSimple: string;
  nameArabic: string | null;
  translatedName: string | null;
  versesCount: number;
  /** Mushaf page where the surah starts (Madani, 604 pages), when known. */
  startPage: number | null;
  bismillahPre: boolean;
}
