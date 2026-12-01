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
const top = films.slice(0, Math.ceil(N / 2));
const rest = films.slice(top.length);
const step = Math.max(1, Math.floor(rest.length / (N - top.length)));
const sample = [...top, ...rest.filter((_, i) => i % step === 0).slice(0, N - top.length)];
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
const stat = { at: 0, id: 0, ok: 0, genre: 0, poster: 0, title: 0 };
for (const f of sample) {
  const year = Number(f.release.slice(0, 4));
  const want = same(f.name);
  const hits = await atSearch(f.name);
  // 開眼搜尋結果裡片名一樣的（連結文字開頭是中文片名，後面可能接英文片名、年份）
  const pick = hits.filter((h) => { const t = same(h.text.split(/\s{2,}|\(|（/)[0]); return t === want || same(h.text).startsWith(want); });
  let line = `${f.release.slice(0, 4)} ${f.name}｜開眼 ${hits.length} 筆、片名相同 ${pick.length} 筆`;
  if (pick.length) stat.at++;
  let done = null;
  for (const h of pick.slice(0, 3)) {
    const d = h.id.slice(5);
    for (const tt of ["tt" + d.slice(1), "tt" + d]) {
      if (!TOKEN) break;
      try {
        const r = await tmdb(`/find/${tt}?external_source=imdb_id&language=zh-TW`);
        const m = (r.movie_results || [])[0];
        if (!m) continue;
        const y = Number(String(m.release_date || "").slice(0, 4)) || 0;
        const nameOk = same(m.title) === want || same(m.original_title) === want;
        const yearOk = y && Math.abs(y - year) <= 1;
        if (nameOk || yearOk) { done = { tt, title: m.title, orig: m.original_title, y, g: m.genre_ids || [], p: m.poster_path || "", how: nameOk ? "片名相同" : "年份相近", at: h.text.slice(0, 40) }; break; }
        else line += `｜${tt} 是《${m.title}》${y}（不採用）`;
      } catch (e) { line += `｜${tt} ${e.message}`; }
      await sleep(250);
    }
    if (done) break;
  }
  if (pick.length && !TOKEN) line += `｜${pick[0].id}（沒有金鑰，沒問 TMDB）`;
  if (done) { stat.ok++; if (done.g.length) stat.genre++; if (done.p) stat.poster++; line += `｜✔ ${done.tt}《${done.title}》${done.orig !== done.title ? "／" + done.orig : ""} ${done.y}（${done.how}）類別 ${done.g.length} 個、海報 ${done.p ? "有" : "無"}`; }
  else if (pick.length) line += "｜✘ TMDB 沒有對應";
  else if (hits.length) line += `｜例：${hits.slice(0, 2).map((h) => h.text.slice(0, 20)).join("、")}`;
  if (TOKEN) { try { const t = await byTitle(f.name, year); if (/^片名規則對得到/.test(t)) stat.title++; line += "\n      " + t; } catch (e) { line += "\n      片名規則：" + e.message; } }
  console.log(line);
  await sleep(1200);
}
console.log(`\n結果：抽 ${sample.length} 部｜開眼找得到同名的 ${stat.at} 部｜TMDB 確認是同一部 ${stat.ok} 部（${Math.round((stat.ok / sample.length) * 100)}%）｜其中有類別 ${stat.genre}、有海報 ${stat.poster}｜現在的片名規則直接對得到 ${stat.title} 部`);
