import { NextResponse, type NextRequest } from "next/server";
import { getVerse } from "@/lib/quran";
import { getVerseMorphology } from "@/lib/morphology/store";
import { alignVerse } from "@/lib/align";
import { getRootGlosses } from "@/lib/rootData";
import { buildQuestions, seededRng } from "@/lib/practice";
import type { GlossedOccurrence } from "@/lib/glossGroups";

// Builds practice questions for one verse. Receives only a verse reference: no user data.
export async function GET(req: NextRequest) {
  const verseKey = req.nextUrl.searchParams.get("verse") ?? "";
  const focus = Number(req.nextUrl.searchParams.get("word")) || undefined;
  const seed = Number(req.nextUrl.searchParams.get("seed")) || Date.now();
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(verseKey);
  if (!m) return NextResponse.json({ error: "Expected ?verse=surah:verse" }, { status: 400 });
  const [s, v] = [Number(m[1]), Number(m[2])];

  const res = await getVerse(s, v);
  if (!res.ok) return NextResponse.json({ error: res.message, reason: res.reason }, { status: 404 });
  const words = alignVerse(res.verse, await getVerseMorphology(s, v));

  const roots = [...new Set(words.filter((w) => w.gloss && w.morph?.root && (!focus || w.position === focus)).map((w) => w.morph!.root!))].slice(0, 8);
  const rootGlosses: Record<string, GlossedOccurrence[]> = {};
  await Promise.all(
    roots.map(async (r) => {
      const g = await getRootGlosses(r, 6);
      if (g) rootGlosses[r] = g.items;
    }),
  );

  const questions = buildQuestions({ verseKey, words, rootGlosses, focus, rng: seededRng(seed) });
  const glossByPos = Object.fromEntries(words.map((w) => [w.position, w.gloss]));
  return NextResponse.json({ questions, glossByPos, origin: res.verse.origin });
}
