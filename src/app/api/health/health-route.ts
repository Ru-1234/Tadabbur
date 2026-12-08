import { NextResponse } from "next/server";
import { getDataMode } from "@/lib/qf/config";
import { fetchAyahTranslation, fetchTranslationResources, fetchVerse, grantedScopes } from "@/lib/qf/client";

export const dynamic = "force-dynamic";

/** Diagnostics for the Quran Foundation connection. Never returns secrets. Open /api/health in a browser. */
export async function GET() {
  const mode = getDataMode();
  if (mode.kind !== "live") return NextResponse.json({ mode: mode.kind });
  const { config } = mode;
  const report: Record<string, unknown> = {
    mode: "live",
    env: config.env,
    requestedScopeSetting: config.scope,
    translationId: config.translationId,
  };
  const step = async (name: string, fn: () => Promise<unknown>) => {
    try {
      report[name] = await fn();
    } catch (err) {
      report[name] = { error: err instanceof Error ? err.message : String(err) };
    }
  };
  await step("grantedScopes", () => grantedScopes(config));
  await step("verse_1_1", async () => {
    const v = await fetchVerse(config, "1:1");
    return { words: v.words?.filter((w) => w.char_type_name === "word").length ?? 0, translationsReturned: v.translations?.length ?? 0 };
  });
  await step("translationResources", async () => {
    const list = await fetchTranslationResources(config);
    return {
      count: list.length,
      configuredIdListed: list.some((t) => t.id === config.translationId),
      englishSample: list.filter((t) => t.language_name?.toLowerCase() === "english").slice(0, 5).map((t) => `${t.id}: ${t.name}`),
    };
  });
  await step("directTranslation_1_1", async () => {
    const t = await fetchAyahTranslation(config, config.translationId, "1:1");
    return t ? { ok: true, resource: t.resource_name ?? t.resource_id } : { ok: false };
  });
  return NextResponse.json(report, { headers: { "Cache-Control": "no-store" } });
}
