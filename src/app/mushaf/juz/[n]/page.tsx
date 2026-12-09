import { notFound, redirect } from "next/navigation";
import { JUZ_COUNT, locateDivision } from "@/lib/quran";
import { Notice } from "@/components/Notice";

/** Opens the mushaf page where this parah (juz) starts, with its first ayah highlighted. */
export default async function GoToParah({ params }: { params: Promise<{ n: string }> }) {
  const n = Number((await params).n);
  if (!Number.isInteger(n) || n < 1 || n > JUZ_COUNT) notFound();
  const found = await locateDivision("juz", n);
  if ("error" in found) return <Notice title={`Parah ${n} could not be opened`}>{found.error}</Notice>;
  redirect(`/mushaf/${found.page}?ayah=${found.verseKey}`);
}
