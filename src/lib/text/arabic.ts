// Arabic text helpers used only to *compare* words from two sources. Displayed text is never altered.

const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ࣓-ࣿ]/g;

/** Letter skeleton: strips diacritics and Quranic annotation marks, unifies alef/ya/hamza-seat variants. */
export function skeleton(text: string): string {
  return text
    .normalize("NFC")
    .replace(MARKS, "")
    .replace(/[ٱأإآٲٳ]/g, "ا")
    .replace(/[ىۦ]/g, "ي")
    .replace(/ۥ/g, "و")
    .replace(/[ؤئ]/g, "ء")
    .replace(/\s+/g, "");
}

export function sameSkeleton(a: string, b: string): boolean {
  return skeleton(a) === skeleton(b);
}
