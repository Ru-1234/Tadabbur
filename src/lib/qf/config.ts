import "server-only";

export type QfEnv = "prelive" | "production";

export interface QfConfig {
  clientId: string;
  clientSecret: string;
  env: QfEnv;
  scope: string;
  translationId: number;
  tokenUrl: string;
  apiBase: string;
}

const ENDPOINTS: Record<QfEnv, { tokenUrl: string; apiBase: string }> = {
  prelive: {
    tokenUrl: "https://prelive-oauth2.quran.foundation/oauth2/token",
    apiBase: "https://apis-prelive.quran.foundation/content/api/v4",
  },
  production: {
    tokenUrl: "https://oauth2.quran.foundation/oauth2/token",
    apiBase: "https://apis.quran.foundation/content/api/v4",
  },
};

export type DataMode = { kind: "live"; config: QfConfig } | { kind: "mock" } | { kind: "unconfigured" };

export function getDataMode(): DataMode {
  if (process.env.TADABBUR_MOCK === "1") return { kind: "mock" };
  const clientId = process.env.QF_CLIENT_ID?.trim();
  const clientSecret = process.env.QF_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return { kind: "unconfigured" };
  const env: QfEnv = process.env.QF_ENV === "production" ? "production" : "prelive";
  return {
    kind: "live",
    config: {
      clientId,
      clientSecret,
      env,
      scope: process.env.QF_SCOPE?.trim() || "content",
      translationId: Number(process.env.QF_TRANSLATION_ID) || 20,
      ...ENDPOINTS[env],
      // Optional overrides, e.g. to point at a local stub server in tests.
      ...(process.env.QF_TOKEN_URL ? { tokenUrl: process.env.QF_TOKEN_URL } : {}),
      ...(process.env.QF_API_BASE ? { apiBase: process.env.QF_API_BASE } : {}),
    },
  };
}

/** Prelive only contains Al-Fatihah and Al-Baqarah. */
export function surahAvailable(mode: DataMode, surah: number): boolean {
  if (mode.kind === "live" && mode.config.env === "prelive") return surah === 1 || surah === 2;
  return true;
}
