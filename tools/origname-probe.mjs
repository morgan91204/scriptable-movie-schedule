// 試驗用（不寫入任何資料）：伺服器用中文片名在 TMDB 對不到的片（ratings-years.json 的 miss），
// 改去開眼電影網用片名搜尋，看能不能找到那部片的頁面、進而知道 IMDb 編號（開眼的電影代號裡就帶著 IMDb 的號碼），
// 再用編號問 TMDB 確認（片名、年份、類別、海報）。印出每一部的結果和總共救回幾成。
// 用法：TMDB_TOKEN=… node tools/origname-probe.mjs [抽幾部=40]
import fs from "node:fs";
import { buildSync } from "esbuild";

const N = Number(process.argv[2]) || 40;
const TOKEN = (process.env.TMDB_TOKEN || "").trim();
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const built = buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "node" });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ry = await (await fetch("https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/ratings-years.json")).json();
const by = JSON.parse(fs.readFileSync(new URL("../dist/boxoffice-years.json", import.meta.url), "utf8"));
const films = [];
for (const y of Object.keys(by.years)) for (const f of by.years[y]) if (ry.miss[core.yearRatingKey(f.name, f.release)]) films.push(f);
films.sort((a, b) => b.total - a.total);
// 抽樣：票房高的一半、其餘平均取
const top = N >= films.length ? films : films.slice(0, Math.ceil(N / 2));
const rest = films.slice(top.length);
const step = Math.max(1, Math.floor(rest.length / (N - top.length)));
const sample = N >= films.length ? films : [...top, ...rest.filter((_, i) => i % step === 0).slice(0, N - top.length)];
console.log(`對不到的片共 ${films.length} 部，抽 ${sample.length} 部試`);

const tmdb = async (path) => {
  const v3 = /^[0-9a-f]{32}$/i.test(TOKEN);
  const r = await fetch("https://api.themoviedb.org/3" + path + (v3 ? (path.includes("?") ? "&" : "?") + "api_key=" + TOKEN : ""), { headers: { accept: "application/json", ...(v3 ? {} : { Authorization: "Bearer " + TOKEN }) }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error("TMDB " + r.status);
  return r.json();
};
const same = (s) => core.normTitle(core.baseTitle(String(s || ""))).replace(/臺/g, "台");
let dumped = 0;
async function atSearch(title) {
  const q = core.baseTitle(title);
  const tries = [
    () => fetch("https://search.atmovies.com.tw/search/", { method: "POST", headers: { "User-Agent": UA, "content-type": "application/x-www-form-urlencoded", Referer: "https://www.atmovies.com.tw/movie/" }, body: "type=all&search_term=" + encodeURIComponent(q) + "&fr=search", signal: AbortSignal.timeout(30000) }),
    () => fetch("https://search.atmovies.com.tw/search/?type=all&search_term=" + encodeURIComponent(q), { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30000) }),
  ];
  for (const t of tries) {
    try {
      const r = await t();
      const html = await r.text();
      const hits = [];
      for (const m of html.matchAll(/href="[^"]*?\/(?:movie|F)\/?(f[a-z]{4}\d{8})\/?[^"]*"[^>]*>([\s\S]{0,200}?)<\/a>/gi)) hits.push({ id: m[1], text: m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() });
      if (dumped < 2) { console.log("  全文：" + html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/\s+/g, " ").slice(1200, 4200)); }
      if (dumped < 2) { dumped++; console.log(`[除錯] 「${q}」狀態 ${r.status}，長度 ${html.length}，連結 ${hits.length} 個`); console.log(hits.slice(0, 6).map((h) => `  ${h.id} ${h.text}`).join("\n")); const i = html.search(/f[a-z]{4}\d{8}/); console.log("  片段：" + html.slice(Math.max(0, i - 300), i + 500).replace(/\s+/g, " ")); }
      if (hits.length) return hits;
    } catch (e) { if (dumped < 2) console.log("[除錯] 搜尋失敗 " + e.message); }
  }
  return [];
}
// 對照組：現在伺服器比對片名的規則（tools/ratings-years.mjs 的 identify）重跑一次，看這些片是不是其實對得到
const same2 = (s) => core.normTitle(String(s || "")).replace(/臺/g, "台").replace(/祕/g, "秘").replace(/爲/g, "為");
async function byTitle(title, year) {
  const tries = core.searchTitles(title);
  const want = Array.from(new Set([same2(title), ...tries.map(same2)].filter(Boolean)));
  const out = [];
  for (const q of Array.from(new Set([...tries, title].filter(Boolean)))) {
    const res = (await tmdb(`/search/movie?language=zh-TW&query=${encodeURIComponent(q)}`)).results || [];
    const hits = res.filter((x) => want.indexOf(same2(x.title)) >= 0 || want.indexOf(same2(x.original_title)) >= 0);
    if (hits.length) return `片名規則對得到：《${hits[0].title}》${String(hits[0].release_date || "").slice(0, 4)}`;
    out.push(`「${q}」→ ${res.slice(0, 3).map((x) => `${x.title}(${String(x.release_date || "").slice(0, 4)})`).join("、") || "沒有結果"}`);
  }
  return "片名規則對不到｜" + out.join("；");
}
// 新的寬鬆比對：搜尋結果前 5 筆裡，上映年差一年以內、片名「幾乎一樣」的，取最有把握的一筆（兩筆一樣有把握就不採用）
async function byLoose(title, year) {
  const tries = core.searchTitles(title);
  const seen = new Set(), cands = [];
  for (const q of Array.from(new Set([...tries, title].filter(Boolean)))) {
    const res = ((await tmdb(`/search/movie?language=zh-TW&query=${encodeURIComponent(q)}`)).results || []).slice(0, 5);
    for (const x of res) {
      if (seen.has(x.id)) continue; seen.add(x.id);
      const y = Number(String(x.release_date || "").slice(0, 4)) || 0;
      if (!y || Math.abs(y - year) > 1) continue;
      const sc = Math.max(core.looseSameFilm(title, x.title), core.looseSameFilm(title, x.original_title));
      if (sc > 0) cands.push({ x, y, sc });
    }
    if (cands.length) break;
  }
  cands.sort((a, b) => b.sc - a.sc);
  if (!cands.length) return null;
  if (cands[1] && cands[1].sc === cands[0].sc) return { tie: cands.slice(0, 2).map((c) => `${c.x.title}(${c.y})`).join(" / ") };
  return cands[0];
}
const stat = { at: 0, id: 0, ok: 0, genre: 0, poster: 0, title: 0, loose: 0, tie: 0 };
for (const f of sample) {
  const year = Number(f.release.slice(0, 4));
  let line = `${year} ${f.name}`;
  try {
    const r = await byLoose(f.name, year);
    if (r && r.tie) { stat.tie++; line += ` ｜兩筆分不出來：${r.tie}`; }
    else if (r) { stat.loose++; line += ` ｜✔ ${r.sc.toFixed(2)}《${r.x.title}》${r.x.original_title !== r.x.title ? "／" + r.x.original_title : ""} ${r.y}`; }
    else line += " ｜✘";
  } catch (e) { line += " ｜" + e.message; }
  console.log(line);
  await sleep(120);
}
console.log(`\n結果：抽 ${sample.length} 部｜寬鬆比對救回 ${stat.loose} 部（${Math.round((stat.loose / sample.length) * 100)}%）｜兩筆分不出來 ${stat.tie} 部`);
