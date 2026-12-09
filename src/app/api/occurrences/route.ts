import { NextResponse, type NextRequest } from "next/server";
import { getRootIndex, getSurahMorphology, getWordMorphology } from "@/lib/morphology/store";
import { findOccurrences } from "@/lib/occurrences";

// Corpus-only: where else this word's dictionary form appears. Receives a word location, nothing else.
export async function GET(req: NextRequest) {
  const m = /^(\d{1,3}):(\d{1,3}):(\d{1,3})$/.exec(req.nextUrl.searchParams.get("loc") ?? "");
  if (!m) return NextResponse.json({ error: "Expected ?loc=surah:verse:word" }, { status: 400 });
  const [s, v, w] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (s < 1 || s > 114) return NextResponse.json({ error: "No such surah." }, { status: 404 });
  const word = await getWordMorphology(s, v, w);
  if (!word) return NextResponse.json({ error: "No Corpus data for this word." }, { status: 404 });
  const result = await findOccurrences(`${s}:${v}:${w}`, word, await getRootIndex(), getSurahMorphology);
  return NextResponse.json(result, { headers: { "Cache-Control": "public, max-age=86400" } });
}
