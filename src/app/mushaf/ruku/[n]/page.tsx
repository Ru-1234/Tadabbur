import { notFound, redirect } from "next/navigation";
import { RUKU_COUNT, locateDivision } from "@/lib/quran";
import { Notice } from "@/components/Notice";

/** Opens the mushaf page where this ruku starts, with its first ayah highlighted. */
export default async function GoToRuku({ params }: { params: Promise<{ n: string }> }) {
  const n = Number((await params).n);
  if (!Number.isInteger(n) || n < 1 || n > RUKU_COUNT) notFound();
  const found = await locateDivision("ruku", n);
  if ("error" in found) return <Notice title={`Ruku ${n} could not be opened`}>{found.error}</Notice>;
  redirect(`/mushaf/${found.page}?ayah=${found.verseKey}`);
}
