import { NextResponse, type NextRequest } from "next/server";
import { getRootIndex, getSurahMorphology } from "@/lib/morphology/store";
import { buildQuiz } from "@/lib/quiz";
import { seededRng } from "@/lib/practice";
import type { MorphWord, SurahMorphology } from "@/lib/morphology/types";

// Root and grammar quiz from bundled Corpus data. Works without API keys; receives no user data.
export async function GET(req: NextRequest) {
  const seed = Number(req.nextUrl.searchParams.get("seed")) || Date.now();
  const roots = await getRootIndex();
  const loaded = new Map<number, SurahMorphology>();

  // Load only the surahs the quiz touches: run, note missing surahs, load them, repeat with the same seed.
  let questions = [] as ReturnType<typeof buildQuiz>;
  for (let pass = 0; pass < 8; pass++) {
    const missing = new Set<number>();
    const lookup = (loc: string): MorphWord | undefined => {
      const [s, v, w] = loc.split(":").map(Number);
      const surah = loaded.get(s);
      if (!surah) {
        missing.add(s);
        return undefined;
      }
      return surah[v]?.find((x) => x.w === w);
    };
    questions = buildQuiz(roots, lookup, seededRng(seed));
    if (!missing.size) break;
    await Promise.all([...missing].map(async (s) => loaded.set(s, await getSurahMorphology(s))));
  }
  return NextResponse.json({ questions });
}
