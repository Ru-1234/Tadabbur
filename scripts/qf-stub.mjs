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
  if (url.pathname.endsWith("/chapters")) {
    res.writeHead(200, {"content-type":"application/json"});
    return res.end(JSON.stringify({ chapters: [{ id: 2, name_simple: "Al-Baqarah", name_arabic: "البقرة", verses_count: 286, translated_name: { name: "The Cow" } }] }));
  }
  res.writeHead(404); res.end("{}");
}).listen(4555, () => console.log("Quran Foundation stub on http://127.0.0.1:4555"));
