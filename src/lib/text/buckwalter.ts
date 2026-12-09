// Arabic letters -> Buckwalter transliteration, used to link roots to corpus.quran.com, which keys by Buckwalter.
const MAP: Record<string, string> = {
  "ء": "'", "آ": "|", "أ": ">", "ؤ": "&", "إ": "<", "ئ": "}", "ا": "A", "ب": "b", "ة": "p", "ت": "t",
  "ث": "v", "ج": "j", "ح": "H", "خ": "x", "د": "d", "ذ": "*", "ر": "r", "ز": "z", "س": "s", "ش": "$",
  "ص": "S", "ض": "D", "ط": "T", "ظ": "Z", "ع": "E", "غ": "g", "ف": "f", "ق": "q", "ك": "k", "ل": "l",
  "م": "m", "ن": "n", "ه": "h", "و": "w", "ى": "Y", "ي": "y",
};

export function toBuckwalter(arabic: string): string {
  return [...arabic].map((c) => MAP[c] ?? "").join("");
}

export function corpusRootUrl(root: string): string {
  return `https://corpus.quran.com/qurandictionary.jsp?q=${encodeURIComponent(toBuckwalter(root))}`;
}
