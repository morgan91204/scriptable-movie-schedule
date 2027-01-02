// 年度票房排行的海報：排行上有七千多部片（2016 年至今），大多已經下檔，場次通、開眼都查不到。
// 手機自己一部一部上網猜又慢又容易配錯（同名的別部片），所以由伺服器用 TMDB 先查好：
// 中文片名要「完全相同」才算，同名多部時照台灣上映日、國別、片長、年份挑，分不出來就空著（tools/find-film.mjs 的 findFilm）。查到的海報存成一份對照表（data 分支的 posters.json），
// App 開年度排行時讀這一份，清單直接有海報。
// 找到的記著，半年內照原本的編號重查一次（TMDB 的資料不可以存超過 6 個月，見 tools/tmdb-fresh.mjs；狀態放在 posters-miss.json 的 tm）；找不到的記在 posters-miss.json，30 天後才再試一次。
// 用法：TMDB_TOKEN=… node tools/posters.mjs <上一份 posters.json> <上一份 posters-miss.json> <輸出 posters.json> <輸出 posters-miss.json> [這一輪的 meta.json]
import fs from "node:fs";
import { buildSync } from "esbuild";
import { moveKeys } from "./box-fix.mjs";
import { findFilm, hintFilm, hintOf } from "./find-film.mjs";
import { loadKnown } from "./film-id.mjs";
import { askFilm, BASE_DAY, checkPoster, freshRun, posterFilm, report, tidy, today, tmdbGet, WEEK } from "./tmdb-fresh.mjs";

const [prevPath, prevMissPath, outPath = "posters.json", outMissPath = "posters-miss.json", metaPath = ""] = process.argv.slice(2);
const TOKEN = (process.env.TMDB_TOKEN || "").trim();
if (!TOKEN) { console.log("沒有 TMDB 金鑰，略過年度排行海報"); process.exit(0); }
const RULES_AT = Date.parse("2026-12-28T13:00:00Z"); // 加了別名比對
const MAX = Number(process.env.POSTERS_MAX) || 3000; // 一次最多查幾部（第一次要分幾輪跑完）
const DAY = 86400e3, now = Date.now();

// 片名比對、簡化用跟 App 同一套（src/core.ts）
const built = buildSync({ stdin: { contents: 'export { normTitle, baseTitle, origTitle, searchTitles, looseSameFilm, communityKey, isMono, comboLike } from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));

const read = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return d; } };
const posters = (read(prevPath, {}).posters) || {}; // 片名鍵|上映年 → TMDB 海報路徑（/xxxx.jpg）
const miss = (read(prevMissPath, {}).miss) || {};
const identDone = (read(prevMissPath, {}).ident) || {}; // 片名鍵|上映年 → 已經照哪個管理員認定的編號拿過海報 // 片名鍵|上映年 → 上次查不到的時間
// 2026-12 清一次：這幾部以前配到後來才推出的同名片（翻拍、另一部），海報是錯的，拿掉用新規則重查
for (const k of ["鬼門|2016", "恐懼的代價|2018", "陽光姐妹淘|2018", "一家之主|2020", "晚班|2020", "逆者|2020", "擅長捉弄人的高木同學劇場版|2022"]) if (Date.now() < Date.parse("2026-12-04")) { delete posters[k]; delete miss[k]; } // 只在這兩天清（之後找到的就是新規則的結果，不用再清）
const tmSt = read(prevMissPath, {}).tm || {}, day = today(now); // 哪一天向 TMDB 查的（沒有日期的當成 2026-11-23）
for (const f of ["at", "t", "x"]) tmSt[f] ||= {};
const { years, countries = [] } = JSON.parse(fs.readFileSync(new URL("../dist/boxoffice-years.json", import.meta.url), "utf8"));

/** 對照表的鍵：去掉標點空白的片名｜上映年（同名不同年的片分開記） */
export const posterKey = (name, release) => `${core.normTitle(name)}|${String(release || "").slice(0, 4)}`;

// 這部片是不是已經認定過是哪一部（管理員認定、其他階段的資料流程認定）：見 tools/film-id.mjs。
// 認定過就照那個 IMDb 編號拿資料，不再用片名去猜——同一部片各項資料要出自同一個來源
const known = await loadKnown(core, []);
const adminOf = (title, year) => known.identOf(title, year, ["admin"]);
const todo = [];
const seen = new Set();
moveKeys([posters, tmSt.at], new Set(Object.values(years).flat().map((x) => posterKey(x.name, x.release))), posterKey); // 票房上映日更正過的（tools/box-fix.json）：海報搬到新的年份
for (const y of Object.keys(years).sort().reverse()) { // 新的年份先查
  for (const x of years[y]) {
    const k = posterKey(x.name, x.release);
    if (seen.has(k)) continue;
    seen.add(k);
    // 查過沒有的 30 天後再試；比對規則放寬（RULES_AT）以前記下的不算數，用新規則重查一次
    const py = Number(String(x.release || "").slice(0, 4)) || 0;
    const adm = adminOf(x.name, py);
    // 管理員認定成 TMDB 沒有的片（從 IMDb 認定，nt）：這張表只放 TMDB 的海報，所以這部片不該有；
    // 以前用片名猜到的那張是同名的別部片（《逃》2026 配到 2020 的 Run），拿掉，也不再用片名去猜
    if (adm && adm.nt) { delete posters[k]; delete miss[k]; continue; }
    if (adm && identDone[k] !== adm.id) { todo.unshift({ k, name: x.name, year: py, io: adm.id }); continue; } // 管理員認定的片：照認定的編號重拿一次海報
    // 人工查證過的（tools/film-hint.json）：名單新增、換了編號時重拿一次；查證過 TMDB 上沒有的（no）清成空白，不用片名找
    const hint = adm ? null : hintOf(core, x.name, 0, py), hk = hint ? (hint.no ? "no" : `h${hint.tm || "tv" + hint.tv}`) : "";
    if (hint && hint.no) { delete posters[k]; delete miss[k]; identDone[k] = hk; continue; }
    if (hint && identDone[k] !== hk) { todo.unshift({ k, name: x.name, year: py, io: hk }); continue; }
    if (tmSt.x[k]) continue; // 滿 6 個月前拿掉的：照編號定期再試（下面的重查），不用片名重猜
    if (posters[k] || (!hint && miss[k] && miss[k] >= RULES_AT && now - miss[k] < (now - Date.parse(x.release) < 120 * DAY ? 3 : 30) * DAY)) continue; // 剛上映的（120 天內）3 天問一次：TMDB 的海報、台灣片名常在上映後才有人補
    todo.push({ k, name: x.name, year: py, release: String(x.release || ""), country: countries[x.c] || "" });
  }
}
console.log(`年度排行共 ${seen.size} 部（不重複）；已有海報 ${Object.keys(posters).length}、查過沒有 ${Object.keys(miss).length}；這次要查 ${Math.min(todo.length, MAX)}／${todo.length}`);

let asked = 0, limited = 0;
const tmdbAny = tmdbGet(TOKEN, () => limited++);
/** 找這部片的海報路徑；找不到回傳空字串；連線出錯丟例外（不算「查過沒有」） */
async function find({ name, year, release, country }) {
  // 管理員認定是 IMDb 的哪一部：直接拿那一部的海報
  // 已經認定過是 IMDb 的哪一部（管理員、上映中、即將上映、歷年評分）：直接拿那一部的海報，不用片名搜尋
  const io = known.identOf(name, year);
  const hint = io && io.src === "admin" ? null : hintOf(core, name, 0, year); // 人工查證過的（tools/film-hint.json）
  if (hint) { asked++; const d = await hintFilm(tmdbAny, hint); return d && /^\/[\w.-]+$/.test(d.poster_path || "") ? d.poster_path : ""; }
  if (io) {
    asked++;
    const r = await fetch(`https://api.themoviedb.org/3/find/${io.id}?external_source=imdb_id&language=zh-TW`, { headers: { accept: "application/json", Authorization: "Bearer " + TOKEN }, signal: AbortSignal.timeout(25000) });
    if (r.ok) { const p = (((await r.json()).movie_results || [])[0] || {}).poster_path || ""; if (/^\/[\w.-]+$/.test(p)) return p; }
    // 管理員認定的片：TMDB 上那一部沒有海報（或查不到）就是沒有，不退回用片名猜——猜到的會是同名的別部片
    if (io.src === "admin") { if (!r.ok) throw new Error("TMDB " + r.status); return ""; }
  }
  const hit = await findFilm(core, (p) => { asked++; return tmdbAny(p); }, name, { release, year, country }); // 跟上映中、歷年評分同一套
  return hit && /^\/[\w.-]+$/.test(hit.poster_path || "") ? hit.poster_path : "";
}

const queue = todo.slice(0, MAX);
let found = 0, none = 0, failed = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let m = queue.shift(); m; m = queue.shift()) {
    try {
      const p = await find(m);
      if (m.io) identDone[m.k] = m.io; // 照認定的編號問過了（拿不到海報不記成「查過沒有」）
      if (p) { posters[m.k] = p; delete miss[m.k]; tmSt.at[m.k] = day; delete tmSt.t[m.k]; delete tmSt.x[m.k]; found++; }
      else if (m.io) delete posters[m.k]; // 照認定的編號拿不到：原本那張是用片名猜的，不算數
      else if (!m.io) { miss[m.k] = now; none++; }
    } catch (_) { failed++; }
  }
}));
// 定期重查：照編號看原本那張還在不在 TMDB，在就不換。編號從評分總表來；讀不到總表的那一輪不查（海報照常顯示）
let late = [];
if (Object.keys(known.ratings).length > 1000) {
  const get = tmdbGet(TOKEN), keys = [...new Set([...Object.keys(posters), ...Object.keys(tmSt.x)])].filter((k) => tmSt.x[k] || posters[k]);
  const out = await freshRun(tmSt, keys, (k) => tmSt.at[k] || BASE_DAY, day, { every: WEEK,
    one: async (k) => {
      const who = posterFilm(k, posters, known.ratings, (n, y) => known.identOf(n, y));
      if (!who) return "gone";
      const { d } = await askFilm(get, who.tm, who.id, "external_ids");
      if (!d) return "gone";
      const p = await checkPoster(get, d, posters[k]);
      if (p) { posters[k] = p; return "ok"; }
      return "blank";
    },
    drop: (k) => { delete posters[k]; },
  });
  report("海報", tmSt, out); late = out.late;
} else console.log("讀不到評分總表：海報這一輪不重查");
// 還在上映的片：App 先看這張表、再看 meta.json，兩邊不同時馬上照同一個規則（checkPoster）看要不要換成台灣版，不等輪到定期重查
{
  const now2 = metaPath ? (read(metaPath, {}).movies || {}) : {}, get = tmdbGet(TOKEN);
  for (const k of Object.keys(posters)) {
    const i = k.lastIndexOf("|"), e = now2[k.slice(0, i)], r = known.ratings[k];
    if (!posters[k] || !e || !e.twp || e.twp === posters[k] || !r || !r.id || !e.im || e.im.id !== r.id || !e.pe || e.pe.id !== r.id || !e.pe.tm) continue;
    try { const d = await get(`/movie/${e.pe.tm}?language=zh-TW`), p = d ? await checkPoster(get, d, posters[k]) : ""; if (p && p !== posters[k]) { console.log(`海報換成現在的主海報：${k}（${posters[k]} → ${p}）`); posters[k] = p; } } catch (_) { failed++; }
  }
}
for (const k of Object.keys(miss)) if (!seen.has(k)) delete miss[k]; // 已經不在排行上的清掉
const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
// 不放時間戳：內容沒變就不會產生新的提交
fs.writeFileSync(outPath, JSON.stringify({ posters: sorted(posters) }) + "\n");
fs.writeFileSync(outMissPath, JSON.stringify({ miss: sorted(miss), ident: sorted(identDone), tm: { ...tidy(tmSt, [...Object.keys(posters), ...Object.keys(tmSt.x)]), late } }) + "\n");
console.log(`這次問了 TMDB ${asked} 次（被要求放慢 ${limited} 次）：找到 ${found}、沒有 ${none}、連線失敗 ${failed}；對照表共 ${Object.keys(posters).length} 部，檔案 ${Math.round(fs.statSync(outPath).size / 1024)}KB`);
