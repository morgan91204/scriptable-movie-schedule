// 每月主題（徽章的每月限定，使用者定的 2026-12）：每個主題各排一份「哪些片算」的名單，網頁伺服器照名單判斷，App 的主題頁也讀同一份。
// 哪個月用哪個主題由網頁伺服器決定（src/badge.ts 的 THEMES 和 web/social.js 的 monthTheme），這裡只管「這部片符不符合」。
//   片名、上映日、國別：dist/boxoffice-years.json（官方票房）；類別、評分、原片年份：ratings-years.json（歷年）、meta.json（上映中）；
//   類別的順序跟電影頁一樣：管理員核可 → 年度總表 → 上映中。影展片：festival-<年>.json
// 用法：node tools/month.mjs <這次的 meta.json> <這次的影展檔資料夾> <輸出資料夾>
//   「歷史不忘」（hist）是人工挑的片單（tools/hist.json）：名單另外帶電影編號 t（TMDB）、i（IMDb），認片先看編號
//   最後整理每個主題的推薦片單（tools/picks.mjs → picks-<主題>.json）
//   輸出 theme-<主題>.json：{ id, k: [片名鍵…], y?: { 年份: [片名鍵…] } }（y = 跟年份有關的主題，只算那一年的）。不放時間：沒變就不會多推一次
import fs from "node:fs";
import path from "node:path";
import { buildSync } from "esbuild";
import { picks } from "./picks.mjs";

const [metaPath = "", festDir = "", out = "."] = process.argv.slice(2);
const RAW = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/";
const OVER = "https://movie-ratings.twmovietime.workers.dev/v2/genre-over";
const get = async (url) => { const r = await fetch(`${url}?t=${Math.floor(Date.now() / 600e3)}`, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`${url} ${r.status}`); return r.json(); };
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (_) { return null; } };

const built = buildSync({ stdin: { contents: 'export { communityKey, yearRatingKey, boxMainCountry, isMono, comboLike } from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, logLevel: "silent" });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
core.setPlatform({ cacheGet: () => null, cacheSet() {}, loadSettingsJSON: async () => null, saveSettingsJSON() {} });

const Y = new Date(Date.now() + 8 * 3600e3).getUTCFullYear();
const has = (...ids) => (f) => f.g.some((x) => ids.includes(x));
/** 主題 → 條件（代號跟 src/badge.ts 的 THEMES 一樣）。start 不限片種，不用名單 */
const RULES = {
  joy: has(35, 10751), top: (f) => f.i >= 7.5 && f.v >= 1000, anim: has(16), home: has(10751), love: has(10749),
  act: has(28, 12), ghost: has(27, 53), old: (f) => f.y > 0 && f.y < Y - 20, real: has(99, 36), tw: (f) => f.c === "台灣",
};

const meta = read(metaPath), box = read(new URL("../dist/boxoffice-years.json", import.meta.url));
if (!meta?.movies || !box?.years) { console.log("每月主題：讀不到上映中或票房資料，略過"); process.exit(1); }
const [ry, ov] = await Promise.all([get(RAW + "ratings-years.json"), get(OVER)]); // 有一份讀不到就整個略過：沿用上一次的名單
const over = ov.over || {}, idents = ov.idents || {};
/** 管理員核可的類別：同名、上映年差超過一年的另外存在「片名鍵|上映年」（跟 core 的 overKeyOf 同一個規則） */
const adminG = (k, yr) => {
  if (yr && over[`${k}|${yr}`]) return over[`${k}|${yr}`];
  const at = Number(idents[k]?.ry) || 0;
  return over[k] && !(at && yr && Math.abs(at - yr) > 1) ? over[k] : null;
};
const films = [];
for (const list of Object.values(box.years)) for (const b of list) {
  const k = core.communityKey(b.name), yr = Number(String(b.release || "").slice(0, 4)) || 0, r = ry.ratings[core.yearRatingKey(b.name, b.release)] || {};
  films.push({ k, name: b.name, id: /^tt\d+$/.test(r.id || "") ? r.id : "", tm: r.tm || 0, rel: yr, g: adminG(k, yr) || r.g || [], i: r.i || 0, v: r.v || 0, y: r.y || 0, c: b.c === undefined ? "" : core.boxMainCountry(box.countries[b.c]) });
}
for (const [k, m] of Object.entries(meta.movies)) {
  const im = m.im || {}, r = (m.r && m.r.imdb) || {};
  films.push({ k, name: "", id: /^tt\d+$/.test(im.id || "") ? im.id : "", tm: 0, rel: im.year >= Y - 1 ? im.year : 0, g: adminG(k, 0) || m.g || [], i: r.score || 0, v: r.votes || 0, y: im.year || 0, c: "" });
}
const uniq = (l) => [...new Set(l.filter(Boolean))].sort();
/** 那一年的影展片：這次有重抓就用這次的，沒有（跨年後的去年）讀已經發佈的 */
const fests = async (y) => { const d = read(path.join(festDir, `festival-${y}.json`)) || (await get(`${RAW}festival-${y}.json`).catch(() => null)); return ((d && d.festivals) || []).flatMap((f) => (f.films || []).map((x) => core.communityKey(x.title))); };
fs.mkdirSync(out, { recursive: true });
const save = (id, d) => { fs.writeFileSync(path.join(out, `theme-${id}.json`), JSON.stringify({ id, ...d })); console.log(`  ${id}：${d.k.length} 部${d.y ? "；" + Object.entries(d.y).map(([y, l]) => `${y} 年 ${l.length} 部`).join("、") : ""}`); };
console.log("每月主題的名單：");
for (const [id, ok] of Object.entries(RULES)) {
  const d = { k: uniq(films.filter(ok).map((f) => f.k)) };
  if (id === "tw") d.y = { [Y - 1]: uniq(await fests(Y - 1)), [Y]: uniq(await fests(Y)) };
  save(id, d);
}
save("year", { k: [], y: Object.fromEntries([Y - 1, Y].map((y) => [y, uniq(films.filter((f) => f.rel === y).map((f) => f.k))])) }); // 去年的也留著：1 月初補算 12 月用
// 推薦片單和「歷史不忘」的名單
const prev = (f) => get(RAW + f).catch(() => null);
const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const hist = await picks({ films, out, prev, today, keyOf: core.communityKey, skip: (n) => core.isMono(n) || core.comboLike(n), rules: { start: (f) => f.rel >= Y - 1, ...RULES, year: (f) => f.rel === Y } });
save("hist", { k: uniq(hist.flatMap((x) => x.k)), t: hist.map((x) => x.t).sort((a, b) => a - b), i: hist.map((x) => x.i).filter(Boolean).sort() });
