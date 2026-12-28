// 年度票房排行的海報：排行上有七千多部片（2016 年至今），大多已經下檔，場次通、開眼都查不到。
// 手機自己一部一部上網猜又慢又容易配錯（同名的別部片），所以由伺服器用 TMDB 先查好：
// 中文片名要「完全相同」才算，同名多部時用年份和評分人數挑。查到的海報存成一份對照表（data 分支的 posters.json），
// App 開年度排行時讀這一份，清單直接有海報。
// 找到的記著，半年內照原本的編號重查一次（TMDB 的資料不可以存超過 6 個月，見 tools/tmdb-fresh.mjs；狀態放在 posters-miss.json 的 tm）；找不到的記在 posters-miss.json，30 天後才再試一次。
// 用法：TMDB_TOKEN=… node tools/posters.mjs <上一份 posters.json> <上一份 posters-miss.json> <輸出 posters.json> <輸出 posters-miss.json>
import fs from "node:fs";
import { buildSync } from "esbuild";
import { aliasFind, hintFilm, hintOf } from "./find-film.mjs";
import { loadKnown } from "./film-id.mjs";
import { askFilm, BASE_DAY, checkPoster, freshRun, posterFilm, report, tidy, today, tmdbGet, WEEK } from "./tmdb-fresh.mjs";

const [prevPath, prevMissPath, outPath = "posters.json", outMissPath = "posters-miss.json"] = process.argv.slice(2);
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
const years = JSON.parse(fs.readFileSync(new URL("../dist/boxoffice-years.json", import.meta.url), "utf8")).years;

/** 對照表的鍵：去掉標點空白的片名｜上映年（同名不同年的片分開記） */
export const posterKey = (name, release) => `${core.normTitle(name)}|${String(release || "").slice(0, 4)}`;

// 這部片是不是已經認定過是哪一部（管理員認定、其他階段的資料流程認定）：見 tools/film-id.mjs。
// 認定過就照那個 IMDb 編號拿資料，不再用片名去猜——同一部片各項資料要出自同一個來源
const known = await loadKnown(core, []);
const adminOf = (title, year) => known.identOf(title, year, ["admin"]);
const todo = [];
const seen = new Set();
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
    if (tmSt.x[k]) continue; // 滿 6 個月前拿掉的：照編號定期再試（下面的重查），不用片名重猜
    if (posters[k] || (!hintOf(core, x.name, 0, py) && miss[k] && miss[k] >= RULES_AT && now - miss[k] < (now - Date.parse(x.release) < 120 * DAY ? 3 : 30) * DAY)) continue; // 剛上映的（120 天內）3 天問一次：TMDB 的海報、台灣片名常在上映後才有人補
    todo.push({ k, name: x.name, year: Number(String(x.release || "").slice(0, 4)) || 0 });
  }
}
console.log(`年度排行共 ${seen.size} 部（不重複）；已有海報 ${Object.keys(posters).length}、查過沒有 ${Object.keys(miss).length}；這次要查 ${Math.min(todo.length, MAX)}／${todo.length}`);

const same = (s) => core.normTitle(String(s || "")).replace(/臺/g, "台").replace(/祕/g, "秘").replace(/爲/g, "為");
const yearOf = (x) => Number(String(x.release_date || "").slice(0, 4)) || 0;
const votes = (x) => Number(x.vote_count) || 0;
const byVotes = (list) => list.slice().sort((a, b) => votes(b) - votes(a))[0];
let asked = 0, limited = 0;
async function search(q) {
  for (let attempt = 0; attempt < 3; attempt++) {
    asked++;
    const r = await fetch(`https://api.themoviedb.org/3/search/movie?language=zh-TW&query=${encodeURIComponent(q)}`, { headers: { accept: "application/json", Authorization: "Bearer " + TOKEN }, signal: AbortSignal.timeout(25000) });
    if (r.status === 429) { limited++; await new Promise((res) => setTimeout(res, 2000 * (attempt + 1))); continue; } // 太快了：等一下再試
    if (!r.ok) throw new Error("TMDB " + r.status);
    return (await r.json()).results || [];
  }
  throw new Error("TMDB 429");
}
const tmdbAny = tmdbGet(TOKEN);
/** 找這部片的海報路徑；找不到回傳空字串；連線出錯丟例外（不算「查過沒有」） */
async function find(name, year) {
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
  name = core.origTitle(name); // 黑白版照原版找
  const tries = core.searchTitles(name);
  const want = Array.from(new Set([same(name), ...tries.map(same)].filter(Boolean)));
  const pool = []; // 每種寫法搜尋結果的前 5 筆（片名沒有一字不差時，拿來做寬鬆比對）
  for (const q of tries) {
    const res = (await search(q)).filter((x) => !year || !yearOf(x) || yearOf(x) <= year + 1); // 比上映年晚一年以上才推出的片不可能是這一部
    pool.push(...res.slice(0, 5));
    const hits = res.filter((x) => x.poster_path && (want.indexOf(same(x.title)) >= 0 || want.indexOf(same(x.original_title)) >= 0));
    if (!hits.length) continue;
    // 同名多部（跟 tools/meta.mjs 同一套挑法）：年份只差一年以內的是那一年的新片；
    // 但它沒人評分、另一部同名的很有名 → 多半是舊片重映；沒有年份接近的 → 舊片重映，挑最多人評分的
    const near = year ? hits.filter((x) => yearOf(x) && Math.abs(yearOf(x) - year) <= 1) : [];
    const famousOther = hits.some((x) => near.indexOf(x) < 0 && votes(x) >= 100);
    const hit = near.length && (votes(byVotes(near)) >= 1 || !famousOther) ? byVotes(near) : byVotes(hits);
    return /^\/[\w.-]+$/.test(hit.poster_path) ? hit.poster_path : "";
  }
  // 片名沒有一字不差的：寬鬆比對（見 core.looseSameFilm），一定要上映年差一年以內，最有把握的那一筆才採用，兩筆一樣就放棄
  if (year) {
    const seenId = new Set();
    const cands = pool.filter((x) => x && x.id && x.poster_path && !seenId.has(x.id) && seenId.add(x.id) && yearOf(x) && Math.abs(yearOf(x) - year) <= 1)
      .map((x) => ({ x, sc: Math.max(core.looseSameFilm(name, x.title), core.looseSameFilm(name, x.original_title)) }))
      .filter((c) => c.sc > 0).sort((a, b) => b.sc - a.sc);
    if (cands.length && !(cands[1] && cands[1].sc === cands[0].sc) && /^\/[\w.-]+$/.test(cands[0].x.poster_path)) return cands[0].x.poster_path;
  }
  // 顯示的片名都對不上：比對別名、各國譯名（tools/find-film.mjs）
  const al = await aliasFind(core, (p) => { asked++; return tmdbAny(p); }, name, pool, { year, poster: true });
  return al && /^\/[\w.-]+$/.test(al.poster_path || "") ? al.poster_path : "";
}

const queue = todo.slice(0, MAX);
let found = 0, none = 0, failed = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let m = queue.shift(); m; m = queue.shift()) {
    try {
      const p = await find(m.name, m.year);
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
for (const k of Object.keys(miss)) if (!seen.has(k)) delete miss[k]; // 已經不在排行上的清掉
const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
// 不放時間戳：內容沒變就不會產生新的提交
fs.writeFileSync(outPath, JSON.stringify({ posters: sorted(posters) }) + "\n");
fs.writeFileSync(outMissPath, JSON.stringify({ miss: sorted(miss), ident: sorted(identDone), tm: { ...tidy(tmSt, [...Object.keys(posters), ...Object.keys(tmSt.x)]), late } }) + "\n");
console.log(`這次問了 TMDB ${asked} 次（被要求放慢 ${limited} 次）：找到 ${found}、沒有 ${none}、連線失敗 ${failed}；對照表共 ${Object.keys(posters).length} 部，檔案 ${Math.round(fs.statSync(outPath).size / 1024)}KB`);
