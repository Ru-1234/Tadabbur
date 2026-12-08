import "server-only";
import type { QfChapter, QfVerse } from "./types";
import type { QfConfig } from "./config";

// Quran Foundation terms allow caching content for up to one week; we revalidate daily.
const REVALIDATE_SECONDS = 60 * 60 * 24;

let token: { value: string; expiresAt: number; env: string } | null = null;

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
  // Credentials hold either the "content" or the "content.quran.read" scope; try the configured one first.
  const scopes = [...new Set([config.scope, "content", "content.quran.read"])];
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
  const json = (await res.json()) as { access_token: string; expires_in?: number };
  // Refresh a minute early so a request never carries an expired token.
  token = { value: json.access_token, env: config.env, expiresAt: Date.now() + ((json.expires_in ?? 3600) - 60) * 1000 };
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
