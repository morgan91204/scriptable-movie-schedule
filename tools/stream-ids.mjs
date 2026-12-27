// 國際串流平台的片號（stream-ids.json）：電影頁「哪裡可以線上看」點平台時直接開那部片。TMDB 只說有沒有上架，不給各平台的連結。
// 用法：node tools/stream-ids.mjs <上一份 stream-ids.json> <輸出檔>；環境變數 DATA_BASE = data 分支的網址（讀歷年評分的電影編號）
//  來源是維基數據（IMDb 編號 → 片號，見 tools/wikidata.mjs），不猜片名、不讀各平台的網站。一天查一次；同一家有兩個以上片號的放棄。
//  輸出 { updated, n: { TMDB 編號: Netflix 片號 }, d: Disney+, a: Apple TV, m: MUBI }；沒有片號的由 App 開搜尋或 TMDB 的播放頁
import fs from "node:fs";
import { streamIds } from "./wikidata.mjs";

const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (_) { return null; } };
const [prevFile, outFile] = process.argv.slice(2), prev = read(prevFile);
if (prev && prev.n && Date.now() - prev.updated < 23 * 36e5) { fs.writeFileSync(outFile, JSON.stringify(prev)); console.log("平台片號：今天查過了"); process.exit(0); }
const r = await fetch(`${process.env.DATA_BASE}/ratings-years.json?t=${Date.now()}`, { signal: AbortSignal.timeout(60000) });
if (!r.ok) throw new Error(`ratings-years.json：${r.status}`);
const tm = {}; // IMDb 編號 → TMDB 編號
for (const v of Object.values((await r.json()).ratings)) if (v.tm && /^tt\d{6,10}$/.test(v.id || "")) tm[v.id] = v.tm;
const ids = Object.keys(tm), out = { updated: Date.now(), n: {}, d: {}, a: {}, m: {} };
for (let i = 0; i < ids.length; i += 400) {
  const got = await streamIds(ids.slice(i, i + 400));
  if (!got) throw new Error("維基數據這次查不到，沿用上一份");
  for (const [id, x] of Object.entries(got)) for (const [k, v] of Object.entries(x)) out[k][tm[id]] = v;
  await nap(500);
}
const size = (o) => ["n", "d", "a", "m"].reduce((s, k) => s + Object.keys(o[k] || {}).length, 0);
if (size(out) < 500 || (prev && size(out) * 2 < size(prev))) throw new Error(`只查到 ${size(out)} 個，不對勁，沿用上一份`);
fs.writeFileSync(outFile, JSON.stringify(out));
console.log(`平台片號：${ids.length} 部查到 Netflix ${Object.keys(out.n).length}、Disney+ ${Object.keys(out.d).length}、Apple TV ${Object.keys(out.a).length}、MUBI ${Object.keys(out.m).length}；${Math.round(fs.statSync(outFile).size / 1024)}KB`);
