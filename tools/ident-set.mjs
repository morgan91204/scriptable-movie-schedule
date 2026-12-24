// 套用電影編號（站長用）：官方票房裡的某一筆其實是 IMDb 的哪一部，跟管理員在 App 的「資料有誤」套用是同一個動作（genre-apply：編號、類別、海報一起換）。
// 只由 GitHub Actions 的「短評管理」執行（使用者同意的，2026-12）。片名、日期要跟票房資料一字不差，編號要在 TMDB 查得到，一筆不對就整批不套用。
// 用法：node tools/ident-set.mjs <check|apply> "片名|2025-10-03=tt31116299; …"（check 只列出原本 → 改成，不用金鑰）
import fs from "node:fs";
import { buildSync } from "esbuild";
const API = "https://movie-ratings.twmovietime.workers.dev";
const [mode = "check", text = ""] = process.argv.slice(2);
const key = process.env.ADMIN_KEY || "", token = (process.env.TMDB_TOKEN || "").trim();
if (mode !== "check" && mode !== "apply") throw new Error("不認得的動作：" + mode);
if (mode === "apply" && key.length < 32) throw new Error("沒有管理金鑰");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [], say = (s) => { console.log(s); out.push(s); };

const built = buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, define: { APP_VERSION: '"tool"', IS_WEB: "false" } });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const mem = {};
core.setPlatform({ cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cachedImage: () => null, cacheImage: async () => null,
  fetchText: async (u, headers) => { const r = await fetch(u, { headers, signal: AbortSignal.timeout(25000) }); return { status: r.status, body: await r.text() }; } });
core.setMetaEnabled(false);
const getOver = async () => { const r = await fetch(`${API}/v2/genre-over?t=${Date.now()}`, { signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error("讀不到目前的認定：" + r.status); return r.json(); };
const tmdb = async (p) => { const r = await fetch("https://api.themoviedb.org/3" + p, { headers: { accept: "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error("TMDB " + r.status); return r.json(); };

const over = await getOver();
await core.posterOver("片刻", "2026-01-01"); // 把目前的認定讀進 core：overWriteKey 要照它決定寫在哪個鍵
await sleep(200);
if (Object.keys(over.idents).length && !Object.keys(over.idents).some((k) => core.identOverOf(k))) throw new Error("目前的認定沒有讀進來，不套用");
const box = JSON.parse(fs.readFileSync(new URL("../dist/boxoffice-years.json", import.meta.url), "utf8"));
const rows = Object.values(box.years).flat();
const plan = [], bad = [];
for (const part of text.split(/[;\n]/).map((s) => s.trim()).filter(Boolean)) {
  const m = part.match(/^(.+)\|(\d{4}-\d\d-\d\d)\s*=\s*(tt\d{6,10})$/);
  if (!m) { bad.push(`看不懂：${part}`); continue; }
  const [, name, day, tt] = m, same = rows.filter((x) => x.release === day && x.name.replace(/\s+/g, " ").trim() === name.replace(/\s+/g, " ").trim());
  if (same.length !== 1) { bad.push(`票房資料裡找不到唯一的一筆：${name}｜${day}`); continue; }
  const hit = ((await tmdb(`/find/${tt}?external_source=imdb_id`)).movie_results || [])[0];
  if (!hit) { bad.push(`TMDB 沒有 ${tt}（${name}）：請在 App 裡用「從 IMDb 找」認定`); continue; }
  const d = await tmdb(`/movie/${hit.id}?language=en-US`), zh = await tmdb(`/movie/${hit.id}?language=zh-TW`);
  const year = Number(String(d.release_date || "").slice(0, 4)) || 0, ry = Number(day.slice(0, 4));
  if (d.imdb_id !== tt || !year || year > ry + 1) { bad.push(`${name}：${tt} 的編號或年份對不上（${d.title} ${year}）`); continue; }
  const k = core.overWriteKey(same[0].name, day), had = over.idents[k];
  if (plan.some((p) => p.k === k)) { bad.push(`${name}：這一批有兩筆會寫到同一個鍵`); continue; }
  if (!had && ((over.over[k] || []).length || over.posters[k])) { bad.push(`${name}：這個片名鍵已經有管理員設過的類別或海報，看不出是哪一年的，請在 App 裡改`); continue; }
  plan.push({ k, name: same[0].name, day, had, g: (d.genres || []).map((x) => x.id).filter((c) => core.GENRES[c]).slice(0, 5), p: zh.poster_path || d.poster_path || "", im: { id: tt, name: String(d.title || d.original_title || "").slice(0, 120), year, ry } });
}
say("| 片名 | 上映日 | 原本的管理員認定 | 改成 | 類別 | 海報 | 存在哪個鍵 |\n|---|---|---|---|---|---|---|");
for (const x of plan) say(`| ${x.name} | ${x.day} | ${x.had ? `${x.had.id} ${x.had.name}` : "沒有"} | ${x.im.id} ${x.im.name}（${x.im.year}） | ${core.genreNames(x.g).join("・")} | ${x.p ? "換" : "不動"} | ${x.k.replace("|", "｜")} |`);
for (const b of bad) say("- ✗ " + b);
if (bad.length || !plan.length) { say("\n有不對的，整批都沒有套用。"); process.exitCode = 1; }
else if (mode === "check") say("\n以上只是預覽，還沒有套用。");
else {
  for (const x of plan) {
    let done = false;
    for (let i = 0; i < 12 && !done; i++) { // 金鑰剛設上去要幾秒才生效：404 就等一下再試
      const r = await fetch(`${API}/admin`, { method: "POST", headers: { "content-type": "application/json", "x-admin-key": key }, body: JSON.stringify({ op: "genre-apply", m: x.k, g: x.g, ...(x.p ? { p: x.p } : {}), im: x.im }) });
      if (r.status === 404) { await sleep(5000); continue; }
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(`${x.name} 沒套用成功：${r.status} ${j.error || ""}`);
      done = true;
    }
    if (!done) throw new Error("金鑰一直沒有生效，請再跑一次");
  }
  let left = plan;
  for (let i = 0; i < 8 && left.length; i++) { if (i) await sleep(10000); const now = await getOver(); left = plan.filter((x) => (now.idents[x.k] || {}).id !== x.im.id); }
  if (left.length) { say(`\n讀回來對不上：${left.map((x) => x.name).join("、")}`); process.exitCode = 1; }
  else say(`\n已套用 ${plan.length} 筆，讀回來核對都正確。評分、簡介要再跑「建立年度排行的評分」才會換。`);
}
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, out.join("\n") + "\n");
