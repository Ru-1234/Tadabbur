import http from "node:http";
import fs from "node:fs";
// Local stand-in for the Quran Foundation API, for development and screenshots only.
// Serves Arabic from the bundled Corpus data and clearly fake "[stub]" glosses and translation.
const dir = process.argv[2] ?? new URL("../generated", import.meta.url).pathname;
http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/oauth2/token") {
    const ok = req.headers.authorization?.startsWith("Basic ");
    res.writeHead(ok ? 200 : 401, {"content-type":"application/json"});
    return res.end(JSON.stringify({ access_token: "tok", token_type: "bearer", expires_in: 3600 }));
  }
  if (req.headers["x-auth-token"] !== "tok" || req.headers["x-client-id"] !== "cid") { res.writeHead(401); return res.end("{}"); }
  const m = /\/verses\/by_key\/(\d+):(\d+)/.exec(url.pathname);
  if (m) {
    const words = JSON.parse(fs.readFileSync(`${dir}/morphology/${m[1]}.json`))[m[2]] || [];
        const out = words.map((w) => ({ position: w.w, char_type_name: "word", text_uthmani: w.ar,
      translation: { text: `[stub gloss ${m[1]}:${m[2]}:${w.w}]` }, transliteration: { text: null } }));
    out.push({ position: words.length + 1, char_type_name: "end", text_uthmani: "x" });
    res.writeHead(200, {"content-type":"application/json"});
    return res.end(JSON.stringify({ verse: { verse_key: `${m[1]}:${m[2]}`, verse_number: +m[2], text_uthmani: words.map(w=>w.ar).join(" "), words: out,
      translations: [{ resource_id: 20, resource_name: "Stub Translation", text: "[stub translation text]<sup foot_note=1>1</sup>" }] } }));
  }
  const pg = /\/verses\/by_page\/(\d+)/.exec(url.pathname);
  if (pg) {
    // Fake layout: page 1 = Al-Fatihah, later pages = 8 ayat of Al-Baqarah each.
    const n = +pg[1];
    const [s, from, to] = n === 1 ? [1, 1, 7] : [2, (n - 2) * 8 + 1, Math.min((n - 1) * 8, 286)];
    const surahData = JSON.parse(fs.readFileSync(`${dir}/morphology/${s}.json`));
    const verses = [];
    for (let v = from; v <= to; v++) verses.push({ verse_key: `${s}:${v}`, verse_number: v, page_number: n, juz_number: 1, ruku_number: Math.ceil(n * 1.1), text_uthmani: surahData[v].map((w) => w.ar).join(" ") });
    res.writeHead(200, {"content-type":"application/json"});
    return res.end(JSON.stringify({ verses, pagination: { next_page: null } }));
  }
  const div = /\/verses\/by_(juz|ruku)\/(\d+)/.exec(url.pathname);
  if (div) {
    // Fake mapping for development only.
    const page = div[1] === "juz" ? Math.min(604, (+div[2] - 1) * 20 + 2) : Math.min(604, Math.ceil(+div[2] / 1.1));
    res.writeHead(200, {"content-type":"application/json"});
    return res.end(JSON.stringify({ verses: [{ verse_key: page === 1 ? "1:1" : `2:${(page - 2) * 8 + 1}`, page_number: page }] }));
  }
  if (url.pathname === "/search/api/v1/search") {
    // Fake translation search: returns two Al-Baqarah ayat for any query.
    const q = url.searchParams.get("query") ?? "";
    res.writeHead(200, {"content-type":"application/json"});
    return res.end(JSON.stringify({ pagination: { current_page: 1, per_page: 10, total_pages: 1, total_records: 2, next_page: null },
      result: { navigation: [], verses: [{ result_type: "ayah", key: "2:153", name: `[stub search hit for <em>${q}</em>]` }, { result_type: "ayah", key: "2:155", name: "[stub search hit]" }] } }));
  }
  if (url.pathname.endsWith("/chapters")) {
    res.writeHead(200, {"content-type":"application/json"});
    return res.end(JSON.stringify({ chapters: [{ id: 1, name_simple: "Al-Fatihah", name_arabic: "الفاتحة", verses_count: 7, pages: [1, 1], bismillah_pre: false }, { id: 2, name_simple: "Al-Baqarah", name_arabic: "البقرة", verses_count: 286, translated_name: { name: "The Cow" }, pages: [2, 49], bismillah_pre: true }] }));
  }
  res.writeHead(404); res.end("{}");
}).listen(4555, () => console.log("Quran Foundation stub on http://127.0.0.1:4555"));
