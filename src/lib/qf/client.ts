import "server-only";
import type { QfChapter, QfTranslation, QfVerse } from "./types";
import type { QfConfig } from "./config";

// Quran Foundation terms allow caching content for up to one week; we revalidate daily.
const REVALIDATE_SECONDS = 60 * 60 * 24;

let token: { value: string; expiresAt: number; env: string; scope: string } | null = null;

export class QfError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

async function requestToken(config: QfConfig, scope: string): Promise<Response> {
  return fetch(config.tokenUrl, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Tadabbur/0.1",
    },
    body: new URLSearchParams({ grant_type: "client_credentials", scope }),
    cache: "no-store",
  });
}

async function getToken(config: QfConfig): Promise<string> {
  if (token && token.env === config.env && Date.now() < token.expiresAt) return token.value;
  // Older credentials hold the broad "content" scope; newer ones hold granular scopes, and the
  // translation endpoints need "content.translations.read" on top of "content.quran.read".
  const granular = "content.quran.read content.translations.read";
  const scopes = [
    ...new Set([config.scope === "content" ? "content" : granular, config.scope, "content", granular, "content.quran.read"]),
  ];
  let res: Response | null = null;
  let detail = "";
  for (const scope of scopes) {
    res = await requestToken(config, scope);
    if (res.ok) break;
    const body = (await res.json().catch(() => ({}))) as { error?: string; error_description?: string };
    detail = [body.error, body.error_description].filter(Boolean).join(": ");
    if (res.status !== 400 || body.error !== "invalid_scope") break;
  }
  if (!res || !res.ok) {
    const hint =
      res?.status === 401 || detail.startsWith("invalid_client")
        ? ` Check QF_CLIENT_ID / QF_CLIENT_SECRET, and that QF_ENV (${config.env}) matches the environment your keys were issued for.`
        : "";
    throw new QfError(`Quran Foundation sign-in failed (${res?.status}${detail ? `, ${detail}` : ""}).${hint}`, res?.status);
  }
  const json = (await res.json()) as { access_token: string; expires_in?: number; scope?: string };
  // Refresh a minute early so a request never carries an expired token.
  token = {
    value: json.access_token,
    env: config.env,
    scope: json.scope ?? "",
    expiresAt: Date.now() + ((json.expires_in ?? 3600) - 60) * 1000,
  };
  return token.value;
}

async function qfGet<T>(config: QfConfig, path: string, params: Record<string, string> = {}, retried = false): Promise<T> {
  const url = new URL(config.apiBase + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, {
    headers: { "x-auth-token": await getToken(config), "x-client-id": config.clientId, "User-Agent": "Tadabbur/0.1" },
    next: { revalidate: REVALIDATE_SECONDS },
  });
  if (res.status === 401 && !retried) {
    token = null;
    return qfGet(config, path, params, true);
  }
  if (!res.ok) throw new QfError(`Quran Foundation request failed (${res.status}) for ${path}`, res.status);
  return (await res.json()) as T;
}

export async function fetchVerse(config: QfConfig, key: string): Promise<QfVerse> {
  const data = await qfGet<{ verse: QfVerse }>(config, `/verses/by_key/${key}`, {
    words: "true",
    language: "en",
    word_fields: "text_uthmani",
    fields: "text_uthmani",
    translations: String(config.translationId),
    translation_fields: "resource_name",
  });
  return data.verse;
}

export async function fetchChapters(config: QfConfig): Promise<QfChapter[]> {
  const data = await qfGet<{ chapters: QfChapter[] }>(config, "/chapters", { language: "en" });
  return data.chapters;
}

/** Scopes granted to the current token (for the /api/health check). */
export async function grantedScopes(config: QfConfig): Promise<string> {
  await getToken(config);
  return token?.scope ?? "";
}

export interface QfTranslationResource {
  id: number;
  name: string;
  author_name?: string;
  language_name?: string;
}

export async function fetchTranslationResources(config: QfConfig): Promise<QfTranslationResource[]> {
  const data = await qfGet<{ translations: QfTranslationResource[] }>(config, "/resources/translations", { language: "en" });
  return data.translations ?? [];
}

export async function fetchAyahTranslation(config: QfConfig, resourceId: number, key: string): Promise<QfTranslation | null> {
  const data = await qfGet<{ translations: QfTranslation[] }>(config, `/translations/${resourceId}/by_ayah/${key}`, {
    fields: "resource_name",
  });
  return data.translations?.[0] ?? null;
}

/** All verses on one page of the Madani mushaf (604 pages), in order. */
export async function fetchPageVerses(config: QfConfig, page: number): Promise<QfVerse[]> {
  const verses: QfVerse[] = [];
  for (let p = 1; p <= 5; p++) {
    const data = await qfGet<{ verses: QfVerse[]; pagination?: { next_page: number | null } }>(config, `/verses/by_page/${page}`, {
      fields: "text_uthmani,juz_number,ruku_number",
      per_page: "50",
      page: String(p),
    });
    verses.push(...(data.verses ?? []));
    if (!data.pagination?.next_page) break;
  }
  return verses;
}

/** First verse of a juz (1-30) or ruku (1-558), with its mushaf page. */
export async function fetchFirstVerseOf(config: QfConfig, kind: "juz" | "ruku", n: number): Promise<QfVerse | null> {
  const data = await qfGet<{ verses: QfVerse[] }>(config, `/verses/by_${kind}/${n}`, {
    fields: "page_number,juz_number,ruku_number",
    per_page: "1",
  });
  return data.verses?.[0] ?? null;
}

// ---- Search API (optional: needs the "search" scope on your Quran Foundation app) ----

let searchToken: { value: string; expiresAt: number; env: string } | null = null;

export type SearchResult = { ok: true; verses: { key: string; text: string }[] } | { ok: false; reason: "scope" | "error"; message: string };

function searchBase(config: QfConfig): string {
  return config.apiBase.replace(/\/content\/api\/v4\/?$/, "/search");
}

/** Searches translations for an English word or phrase. Results are fetched live and never stored. */
export async function qfSearch(config: QfConfig, query: string): Promise<SearchResult> {
  try {
    if (!searchToken || searchToken.env !== config.env || Date.now() >= searchToken.expiresAt) {
      const res = await requestToken(config, "search");
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return body.error === "invalid_scope" || res.status === 400
          ? { ok: false, reason: "scope", message: "Your Quran Foundation app does not have the search scope." }
          : { ok: false, reason: "error", message: `Quran Foundation sign-in for search failed (${res.status}).` };
      }
      const json = (await res.json()) as { access_token: string; expires_in?: number };
      searchToken = { value: json.access_token, env: config.env, expiresAt: Date.now() + ((json.expires_in ?? 3600) - 60) * 1000 };
    }
    const url = new URL(searchBase(config) + "/api/v1/search");
    url.search = new URLSearchParams({
      mode: "quick",
      query,
      indexes: "translations",
      translation_ids: String(config.translationId),
      versesResultsNumber: "10",
      highlight: "0",
    }).toString();
    const res = await fetch(url, {
      headers: { "x-auth-token": searchToken.value, "x-client-id": config.clientId, "User-Agent": "Tadabbur/0.1" },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (res.status === 401 || res.status === 403) {
      searchToken = null;
      return { ok: false, reason: "scope", message: "Your Quran Foundation app is not allowed to use search." };
    }
    if (!res.ok) return { ok: false, reason: "error", message: `Quran Foundation search failed (${res.status}).` };
    const data = (await res.json()) as { result?: { verses?: { key: string | number; name: string; result_type?: string }[] } };
    const verses = (data.result?.verses ?? [])
      .filter((v) => /^\d{1,3}:\d{1,3}$/.test(String(v.key)))
      .map((v) => ({ key: String(v.key), text: v.name.replace(/<[^>]*>/g, "").trim() }));
    return { ok: true, verses };
  } catch {
    return { ok: false, reason: "error", message: "Could not reach Quran Foundation search." };
  }
}
