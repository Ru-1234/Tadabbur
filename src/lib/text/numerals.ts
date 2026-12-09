/** 153 -> "١٥٣" (Arabic-Indic digits), used for ayah-end markers. */
export function arabicDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}
