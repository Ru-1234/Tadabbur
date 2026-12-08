// The provenance registry. Every fact in the UI points at one of these entries.

export type Tier = "text" | "human" | "data" | "team" | "mock";

export interface SourceInfo {
  id: SourceId;
  tier: Tier;
  /** Short chip label */
  label: string;
  title: string;
  description: string;
  caveat?: string;
  url: string;
  licence: string;
}

export type SourceId = "quran-text" | "translation" | "word-gloss" | "qac" | "team" | "mock";

export const TIER_LABEL: Record<Tier, string> = {
  text: "Verified Quran text",
  human: "Named human work",
  data: "Annotated data",
  team: "Written by the Tadabbur team",
  mock: "Mock data",
};

export const SOURCES: Record<SourceId, SourceInfo> = {
  "quran-text": {
    id: "quran-text",
    tier: "text",
    label: "Quran text · Quran Foundation",
    title: "Quran text (Uthmani script)",
    description:
      "The Arabic text is fetched live from the Quran Foundation Content API, the service behind Quran.com, and is shown without modification.",
    url: "https://api-docs.quran.foundation/",
    licence: "Quran Foundation developer terms: attribution required, text must not be modified, not redistributed in this repository.",
  },
  translation: {
    id: "translation",
    tier: "human",
    label: "Translation",
    title: "Verse translation",
    description:
      "A published human translation served by the Quran Foundation API. The translator is named on every verse. A translation is one person's or team's understanding, not the Quran itself.",
    url: "https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/content-apis/",
    licence: "Quran Foundation developer terms.",
  },
  "word-gloss": {
    id: "word-gloss",
    tier: "human",
    label: "Word gloss · Quran Foundation",
    title: "Word-by-word glosses",
    description:
      "A short English gloss for each Arabic word in this verse, from the Quran Foundation word-by-word data. Glosses follow the context of the verse, which is why the same root can be glossed differently elsewhere.",
    caveat: "Glosses are learning aids, not a translation. Read them together with the full translation.",
    url: "https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/word-by-word-translations/",
    licence: "Quran Foundation developer terms.",
  },
  qac: {
    id: "qac",
    tier: "data",
    label: "Morphology · Quranic Arabic Corpus",
    title: "Roots, lemmas and grammar",
    description:
      "Part of speech, root, lemma and grammatical features from the Quranic Arabic Corpus (University of Leeds), via a community-corrected copy of its v0.4 morphology. Tadabbur only translates the grammar tags into plain English.",
    caveat:
      "The Corpus describes its morphology as human-reviewed, estimated 99% accurate and still undergoing correction. Some words have more than one accepted analysis; this shows one.",
    url: "https://corpus.quran.com/faq.jsp",
    licence: "GNU General Public License; the Corpus asks for non-commercial use and citation.",
  },
  team: {
    id: "team",
    tier: "team",
    label: "Tadabbur team",
    title: "Written by the Tadabbur team",
    description:
      "Reflection prompts, practice question wording and help text are written by the people who built this app. They ask about the text; they never explain what a verse means.",
    caveat: "Not reviewed by a scholar.",
    url: "/sources",
    licence: "GPL-3.0, like the rest of the app.",
  },
  mock: {
    id: "mock",
    tier: "mock",
    label: "Mock mode",
    title: "Mock mode (no API credentials)",
    description:
      "The app is running without Quran Foundation credentials. Arabic words are assembled from the bundled Quranic Arabic Corpus data; translations and glosses are not available and are not invented.",
    url: "/sources",
    licence: "—",
  },
};

export function corpusWordUrl(s: number, v: number, w: number): string {
  return `https://corpus.quran.com/wordmorphology.jsp?location=(${s}:${v}:${w})`;
}
