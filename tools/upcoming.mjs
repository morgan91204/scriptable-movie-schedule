// 即將上映的片單：場次通只有「已經排了場次」的片（通常上映前一兩週才有），更遠的要另外找。
// 官方（文化部影視局）的分級資料一年才公布一次，沒辦法用；所以用開眼電影網的「近期上映」：
//   /movie/next/0/ ＝ 未來八週每一週要上映的片（完整）；/movie/next/ ＝ 更遠的重點片（有分級、片長）。
// 海報不直接連開眼的圖：開眼的電影代碼後面就是 IMDb 編號，用它到 TMDB 查海報（查過的記著，不再查）。
// 一天只抓四次（六小時內抓過就沿用上一份）。
// 用法：TMDB_TOKEN=… node tools/upcoming.mjs <上一份 upcoming.json> <輸出 upcoming.json> [這一輪的 meta.json] [上一份 upcoming-src.json] [輸出 upcoming-src.json]
import fs from "node:fs";
import { cleanIntro, creditsOf, creditFields, notePeople, introAny } from "./intro-text.mjs";
import { aliasFind, hintFilm, hintOf } from "./find-film.mjs";
import { atCodeCandidates, atCodeOf, loadKnown } from "./film-id.mjs";
import { buildSync } from "esbuild";
import { joinUp, splitUp } from "./upcoming-src.mjs";
import { findMore, moreKeep, applyTw, KEEP_DAYS } from "./upcoming-more.mjs";

const [prevPath, outPath = "upcoming.json", metaPath = "", prevSrcPath = "", outSrcPath = "upcoming-src.json"] = process.argv.slice(2);
const TOKEN = (process.env.TMDB_TOKEN || "").trim();
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const AT = "https://www.atmovies.com.tw";
const HOUR = 3600e3, DAY = 24 * HOUR, now = Date.now();
const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
const prev = joinUp(read(prevPath), read(prevSrcPath)) || { at: 0, films: [], tmdb: {} };
const today = new Date(now + 8 * HOUR).toISOString().slice(0, 10); // 台灣的今天

const text = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const iso = (d) => d.replace(/\//g, "-");
/** 原文片名：全是漢字的（華語片，常常只是簡體寫法）不顯示 */
const enOf = (t) => (t && t.en && /[A-Za-zぁ-ヿ가-힣\u0600-\u06FF\u0400-\u04FF\u0E00-\u0E7F]/.test(t.en) ? t.en : "");
const CERT = { G: "普遍級", P: "保護級", F2: "輔12級", F5: "輔15級", R: "限制級" };

/** 「未來八週」那一頁：每個日期一個標題，底下是那一天上映的片 */
export function parseWeeks(html) {
  const out = [];
  const parts = html.split(/<h2 class="major"><span>(\d{4}\/\d{2}\/\d{2})<\/span><\/h2>/);
  for (let i = 1; i < parts.length; i += 2) {
    const release = iso(parts[i]);
    const block = parts[i + 1].split(/<h2 /)[0];
    // 這一頁的日期是「那一週」的日期，不是每部片確切的上映日：先標成大約（approx），之後到電影頁查確切的
    for (const m of block.matchAll(/<a href="\/movie\/(f\w+)\/"><img[^>]*alt="([^"]*)"/g)) out.push({ id: m[1], title: text(m[2]), release, approx: true });
  }
  return out;
}
/** 「近期上映推薦」那一頁：比較遠的重點片，有上映日期、分級、片長 */
export function parseFeatured(html) {
  const out = [];
  for (const li of html.matchAll(/<li><a href="\/movie\/(f\w+)\/"><img[^>]*alt="([^"]*)"[\s\S]*?<\/li>/g)) {
    const d = li[0].match(/上映日期：(?:<a[^>]*>)?\s*(\d{4}\/\d{2}\/\d{2})/);
    if (!d) continue;
    const cert = (li[0].match(/cer_(\w+)\.gif/) || [])[1];
    const mins = Number((li[0].match(/片長：\s*(\d+)\s*分/) || [])[1]) || 0;
    out.push({ id: li[1], title: text(li[2]), release: iso(d[1]), rating: CERT[cert] || "", runtime: mins, approx: false });
  }
  return out;
}

/** 開眼電影頁的「劇情簡介」（片商提供的文案）：只取簡介那一段的文字，連結、圖片拿掉；不適合顯示就回傳空字串（見 cleanIntro） */
export function parseAtIntro(html) {
  const m = String(html || "").match(/<!--\s*Story info start\s*-->([\s\S]*?)<!--\s*Story info end\s*-->/);
  if (!m) return "";
  const t = m[1].replace(/<!--[\s\S]*?-->/g, " ").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/^\s*劇情簡介/, "").replace(/\s*《\s*/g, "《").replace(/\s*》\s*/g, "》")
    .replace(/\s+([、，。！？：；）」』])/g, "$1").replace(/([（「『、，。！？：；])\s+/g, "$1"); // 中文標點兩邊多出來的空白（連結拿掉後留下的）
  return cleanIntro(t);
}

async function page(path) {
  const r = await fetch(AT + path, { headers: { "User-Agent": UA, accept: "text/html" }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`開眼 ${path} ${r.status}`);
  return await r.text();
}

/** 剛上映的片（上映日在最近 7 天內）：片子一上映，場次來源就不再給上映日，這份片單也把它拿掉，
 *  App 首頁的「本週新片」會認不出它是這星期上映的。所以另外留一份「片名＋上映日」（recent），
 *  從上一份的片單和上一份的 recent 接下來；只當線索用，不放回 films（其他畫面照舊只看還沒上映的片） */
export function recentOf(films, old, today) {
  const from = new Date(Date.parse(today + "T00:00:00Z") - 7 * DAY).toISOString().slice(0, 10);
  const out = new Map();
  for (const f of [...(Array.isArray(old) ? old : []), ...(Array.isArray(films) ? films : [])]) {
    if (!f || typeof f.title !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(f.release || "") || f.approx) continue;
    if (f.release > today) { out.delete(f.title); continue; } // 延期了：較新的那一筆說還沒上映，舊的紀錄拿掉
    if (f.release <= from) continue;
    out.set(f.title, { title: f.title, release: f.release });
  }
  return Array.from(out.values()).sort((a, b) => a.release.localeCompare(b.release) || a.title.localeCompare(b.title, "zh-Hant"));
}

if (process.argv[1] && process.argv[1].endsWith("upcoming.mjs")) {
  const tmdbGet = async (path) => {
    const r = await fetch(`https://api.themoviedb.org/3${path}`, { headers: { accept: "application/json", Authorization: "Bearer " + TOKEN }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error("TMDB " + r.status);
    return r.json();
  };
  let coreMem;
  /** 片名鍵這些規則：從 src/core.ts 編一份來用（編不出來是 null） */
  const coreOnce = async () => {
    if (coreMem !== undefined) return coreMem;
    try {
      const built = buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
      coreMem = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
    } catch (e) { coreMem = null; console.log("core 編不出來：" + String((e && e.message) || e).slice(0, 120)); }
    return coreMem;
  };
  const DRY = !!process.env.UPCOMING_DRY; // 試跑：一定查 TMDB，並把沒列的原因都印出來
  /** 每一條寫檔的路都經過這裡：TMDB 的台灣上映日（一天查一次，見 tools/upcoming-more.mjs）、開眼那一份的日期照「TMDB → 開眼」、補進來的片去重，再寫檔 */
  const done = async (o) => {
    let more = Array.isArray(prev.more) ? prev.more : [], tw = prev.tw && typeof prev.tw === "object" ? { ...prev.tw } : {}, moreAt = Number(prev.moreAt) || 0;
    const core = await coreOnce();
    if (core && TOKEN && (DRY || process.env.MORE_NOW || now - moreAt >= 20 * HOUR)) {
      const skip = (read(new URL("./more-skip.json", import.meta.url).pathname) || []).map(Number);
      const known = await loadKnown(core, ["upcoming"]).catch(() => null);
      const r = await findMore({ get: tmdbGet, prev, films: o.films, today, core, skip, known, fs, dry: DRY }).catch((e) => { console.log("TMDB 的台灣上映日這次沒查成，沿用上一份：" + String((e && e.message) || e).slice(0, 120)); return null; });
      if (r && r.fail) console.log(r.fail);
      else if (r) { more = r.more; tw = r.tw; moreAt = now; if (r.log.length) console.log("TMDB 的台灣上映日：\n" + r.log.join("\n")); }
    }
    if (core) {
      const diff = applyTw(o.films, tw, o.extra, today);
      o.films = o.films.filter((f) => f.release > today).sort((a, b) => a.release.localeCompare(b.release) || a.title.localeCompare(b.title, "zh-Hant"));
      const k = moreKeep(more, o.films, o.tmdb, (metaPath && (read(metaPath) || {}).movies) || {}, today, core);
      more = k.keep;
      const old = new Date(Date.parse(today + "T00:00:00Z") - KEEP_DAYS * DAY).toISOString().slice(0, 10);
      for (const id of Object.keys(tw)) if (!(tw[id] > old)) delete tw[id];
      console.log(`TMDB 補了 ${more.length} 部（沒有 IMDb 編號 ${more.filter((m) => !m.tt).length}、沒有海報 ${more.filter((m) => !m.poster).length}）；台灣上映日 ${Object.keys(tw).length} 筆${moreAt === now ? "（這次查的）" : ""}`);
      if (diff.length && (DRY || moreAt === now)) console.log("上映日開眼和 TMDB 不同（用 TMDB 的）：\n" + diff.map(([t, a, b]) => `  ${t}：開眼 ${a}、TMDB ${b}`).join("\n"));
      if ((DRY || moreAt === now) && k.drop.length) console.log("沒補進清單的：\n" + k.drop.map(([t, w]) => `  ${t}：${w}`).join("\n"));
      if (DRY) console.log("補進清單的：\n" + more.map((m) => `  ${m.release} ${m.title}${m.en ? "｜" + m.en : ""}｜TMDB ${m.tm}${m.tt ? " " + m.tt : "｜沒有 IMDb 編號"}${m.y ? "｜" + m.y + " 年" : ""}${m.runtime ? "" : "｜沒有片長"}${m.poster ? "" : "｜沒有海報"}${m.intro ? (m.il ? "｜簡介是 " + m.il : "") : "｜沒有簡介"}`).join("\n"));
    }
    const two = splitUp({ ...o, more, tw, moreAt });
    fs.writeFileSync(outPath, JSON.stringify(two.app) + "\n");
    fs.writeFileSync(outSrcPath, JSON.stringify(two.src) + "\n");
  };
  if (now - (prev.at || 0) < 6 * HOUR && (prev.films || []).length && prev.dates) { // 沒有 dates 的是舊格式：重抓
    // 六小時內抓過：沿用，只把已經過了上映日的拿掉
    const films = prev.films.filter((f) => f.release > today);
    await done({ ...prev, films: films.map((f) => ({ ...f })), recent: recentOf(prev.films, prev.recent, today) });
    console.log(`六小時內抓過，沿用上一份（${films.length} 部）`);
    process.exit(0);
  }
  // 沿用上一份時 recent 還是要重算（過了午夜剛上映的片要記下來）；at 不動，下一輪照樣重抓
  const keepPrev = async () => { if (!prevPath || !fs.existsSync(prevPath)) return; if (Array.isArray(prev.films)) await done({ ...prev, films: prev.films.map((f) => ({ ...f })), recent: recentOf(prev.films, prev.recent, today) }); else fs.copyFileSync(prevPath, outPath); };
  let weeks, featured;
  try {
    weeks = parseWeeks(await page("/movie/next/0/"));
    await new Promise((r) => setTimeout(r, 1500));
    featured = parseFeatured(await page("/movie/next/"));
  } catch (e) {
    console.log("開眼讀不到，沿用上一份：" + (e.message || e));
    await keepPrev();
    process.exit(0);
  }
  if (!weeks.length && !featured.length) {
    console.log("開眼的頁面解析不出任何片（版面可能改了），沿用上一份");
    await keepPrev();
    process.exit(0);
  }
  // 兩頁合在一起：同一部片以「推薦」那一頁的為主（多了分級、片長）
  const byId = new Map();
  for (const f of weeks) byId.set(f.id, f);
  for (const f of featured) byId.set(f.id, { ...(byId.get(f.id) || {}), ...f });
  const all = Array.from(byId.values()).filter((f) => f.title);
  // 上映前就有特別場（搶先場、口碑場、海報場）的片：上映日離現在超過八週、開眼的近期上映還沒列，場次一沒了就哪裡都找不到。
  // tools/meta.mjs 照認定的編號在開眼那部片的頁面查到上映日的（rds: "at"），記在 extra，到上映日前都放在片單裡；開眼自己列了就用開眼的
  const extra = {};
  for (const [id, x] of Object.entries(prev.extra || {})) if (x && x.title && x.release > today) extra[id] = x;
  for (const e of Object.values((metaPath && (read(metaPath) || {}).movies) || {})) {
    const code = e ? atCodeOf(e.p) || atCodeOf(e.pok) : "";
    const ok = !!code && /^\d{4}-\d\d-\d\d$/.test(e.rd || "") && e.rd > today;
    // 還在片單上的片照現在的資料：日期改了就跟著改、日期沒了或已經上映就拿掉；不在片單上的沿用上一份
    if (code && extra[code] && !ok) delete extra[code]; else if (code && extra[code] && ok) extra[code].release = e.rd;
    const id = ok && e.rds === "at" && e.rdn ? code : "";
    if (id) extra[id] = { title: text(e.rdn).replace(/\s*[（(][^（()）]*場[)）]\s*$/, ""), release: e.rd };
  }
  for (const [id, x] of Object.entries(extra)) if (!byId.has(id)) all.push({ id, title: x.title, release: x.release, approx: false });
  // 只知道「哪一週」的片：到它的電影頁查確切的上映日期（一部片只查一次，記在 dates；一次最多查 60 部，每部隔 1.2 秒）
  const dates = prev.dates || {};
  let looked = 0;
  for (const f of all) {
    if (!f.approx) continue;
    const old = dates[f.id];
    if (!old && looked < 60) {
      looked++;
      await new Promise((r) => setTimeout(r, 1200));
      try {
        const h = await page(`/movie/${f.id}/`);
        const d = h.match(/上映日期[：:]\s*(?:<[^>]*>\s*)*(\d{4})\/(\d{1,2})\/(\d{1,2})/);
        const mins = Number((h.match(/片長[：:]\s*(\d+)\s*分/) || [])[1]) || 0;
        dates[f.id] = { d: d ? `${d[1]}-${d[2].padStart(2, "0")}-${d[3].padStart(2, "0")}` : "", mins, at: now };
      } catch (_) { /* 這次讀不到：下次再查 */ }
    }
    const got = dates[f.id];
    // 電影頁的日期要跟「那一週」差不多（前後十天內）才採用，免得抓到別的日期（例如重映片的舊上映日）
    if (got && got.d && Math.abs(Date.parse(got.d) - Date.parse(f.release)) <= 10 * DAY) { f.release = got.d; f.approx = false; }
    if (got && got.mins && !f.runtime) f.runtime = got.mins;
  }
  for (const k of Object.keys(dates)) if (!byId.has(k) && !extra[k] && now - dates[k].at > 30 * DAY) delete dates[k];
  const list = all.filter((f) => f.release > today);

  // 海報：開眼代碼「f＋一個字母＋兩碼國別＋IMDb 編號」→ 到 TMDB 用 IMDb 編號查。查過的記在 tmdb（找不到的隔天再試）
  const tmdb = prev.tmdb || {};
  let asked = 0, verified = 0, unverified = 0;
  const matchLog = []; // 這次不是靠開眼代號對到的（沿用認定、片名搜尋）：印出來逐筆看
  // 開眼代號對不到的片：先問其他階段、管理員的認定（tools/film-id.mjs），再用中文片名搜尋 TMDB。
  // 認定只要片名鍵（communityKey、normTitle），從 src/core.ts 編一份來用
  let known = null, cx = null;
  if (TOKEN) {
    try {
      const core = (cx = await coreOnce());
      if (core) known = await loadKnown(core, ["upcoming"]);
    } catch (e) { console.log("讀不到已有的認定，這次只用片名搜尋：" + String((e && e.message) || e).slice(0, 120)); }
  }
  const plain = (t) => String(t || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  if (TOKEN) {
    for (const f of list) {
      const cands = atCodeCandidates(f.id); // 開眼代號可能對應的 IMDb 編號（八位數、或去掉第一碼的七位數）；也可能是開眼自己編的，所以下面要驗證
      const num = cands.length;
      const old = tmdb[f.id], hint = cx ? hintOf(cx, f.title, f.runtime) : null;
      // 簡介（o）是後來才加的：舊的紀錄沒有這一欄，重查一次
      // 導演、演員（d、c）也是後來才加的：沒有 d 這一欄的重查一次
      // v = 2：加了驗證之後查的；舊的紀錄（沒驗證過編號是不是這部片）重查一次
      // v = 3：加了監製、編劇、人物編號（i）和 TMDB 電影編號（tm）之後查的
      // v = 4：演員整份都收（不再只收 10 位）之後查的
      // v = 5：開眼代號對不到時，加了「沿用認定、用片名搜尋」之後查的；v4 沒對到的（沒有 tm）重查一次
      if (!process.env.RECHECK && old && (old.v === 5 || (old.v === 4 && old.tm)) && old.o !== undefined && old.d !== undefined && (old.p || now - old.at < DAY) && !(hint && hint.tm && old.tm !== hint.tm)) continue; // 沒有海報的一天問一次（TMDB 常在上映前才有人補；以前 7 天）
      try {
        asked++;
        // 兩個可能的編號都問，要「片名一樣」或「上映年差一年以內」才算是這部片；都對不上就當作沒有（寧可沒有，不要拿到別部片的海報和簡介）
        let hit = null, tt = "", how = "";
        const want = plain(f.title), relYear = Number(String(f.release || "").slice(0, 4)) || 0;
        if (hint && hint.tm) { hit = await hintFilm(tmdbGet, hint); tt = hint.id || ""; how = "人工查證"; }
        else for (const c of cands) {
          const r = await fetch(`https://api.themoviedb.org/3/find/${c}?external_source=imdb_id&language=zh-TW`, { headers: { accept: "application/json", Authorization: "Bearer " + TOKEN }, signal: AbortSignal.timeout(20000) });
          if (!r.ok) throw new Error("TMDB " + r.status);
          const h = ((await r.json()).movie_results || [])[0];
          if (!h) continue;
          const y = Number(String(h.release_date || "").slice(0, 4)) || 0;
          if (plain(h.title) === want || (f.en && plain(h.original_title) === plain(f.en)) || (y && relYear && Math.abs(y - relYear) <= 1)) { hit = h; tt = c; verified++; how = "code"; break; }
          unverified++;
        }
        // 開眼代號對不到：已經認定過是哪一部（管理員 → 上映中 → 歷年）就照那個 IMDb 編號拿
        const k = !hit && known ? known.identOf(f.title, relYear) : null;
        if (k && k.id) {
          const h = ((await tmdbGet(`/find/${k.id}?external_source=imdb_id&language=zh-TW`)).movie_results || [])[0];
          if (h) { hit = h; tt = k.id; how = "認定・" + k.src; }
        }
        // 還是沒有：用中文片名搜尋，只收「片名一字不差、上映年差一年以內」而且只有一筆的（寧可沒有，不要配到別部片）
        if (!hit && relYear) {
          const res = ((await tmdbGet(`/search/movie?language=zh-TW&include_adult=false&query=${encodeURIComponent(f.title)}`)).results || []);
          const ok = res.filter((h) => { const y = Number(String(h.release_date || "").slice(0, 4)) || 0; return plain(h.title) === want && y && Math.abs(y - relYear) <= 1; });
          if (ok.length === 1) {
            hit = ok[0]; how = "片名搜尋";
            const ex = await tmdbGet(`/movie/${hit.id}/external_ids`).catch(() => null);
            if (ex && /^tt\d{6,10}$/.test(ex.imdb_id || "")) tt = ex.imdb_id;
          } else if (cx && !ok.length && (hit = await aliasFind(cx, tmdbGet, f.title, res.slice(0, 5), { year: relYear, runtime: f.runtime || 0 }))) {
            how = "別名";
            const ex = await tmdbGet(`/movie/${hit.id}/external_ids`).catch(() => null);
            if (ex && /^tt\d{6,10}$/.test(ex.imdb_id || "")) tt = ex.imdb_id;
          } else matchLog.push(`  沒對到：${f.title}（${f.release}）片名搜尋 ${res.length} 筆、片名年份都對得上 ${ok.length} 筆`);
        }
        if (hit && how !== "code") matchLog.push(`  ${how}：${f.title}（${f.release}）→ TMDB ${hit.id}《${hit.title}》${hit.original_title && hit.original_title !== hit.title ? `（${hit.original_title}）` : ""} ${hit.release_date || "?"}${tt ? " " + tt : ""}`);
        const p = hit && /^\/[\w.-]+$/.test(hit.poster_path || "") ? hit.poster_path : "";
        let cr = { director: "", cast: "" };
        if (hit && hit.id) {
          const c = await fetch(`https://api.themoviedb.org/3/movie/${hit.id}/credits?language=zh-TW`, { headers: { accept: "application/json", Authorization: "Bearer " + TOKEN }, signal: AbortSignal.timeout(20000) });
          if (c.ok) { cr = creditsOf(await c.json()); notePeople(fs, cr); }
        }
        const io = hit && hit.id ? await introAny(tmdbGet, hit.id, hit.overview, hit.original_language).catch(() => ({})) : {};
        tmdb[f.id] = { p, en: hit ? String(hit.original_title || "").slice(0, 120) : "", o: io.t && !io.l ? io.t : "", ...(io.l ? { fo: io.t, fl: io.l } : {}), oq: 1, d: cr.director, c: cr.cast, ...(cr.producer ? { pr: cr.producer } : {}), ...(cr.writer ? { w: cr.writer } : {}), ...(cr.ids ? { i: cr.ids } : {}), ...(hit && hit.id ? { tm: Number(hit.id), y: Number(String(hit.release_date || "").slice(0, 4)) || 0 } : {}), at: now, v: 5, ...(tt ? { tt } : {}) }; // tt = 驗證過的 IMDb 編號（上映後其他資料流程直接沿用）
      } catch (_) { /* 連線出錯：下次再查 */ }
      await new Promise((r) => setTimeout(r, 60));
    }
  }
  // 簡介的備用來源（oq = 1：問過了）：TMDB 沒有繁中簡介時，先問港繁、英文（舊紀錄只問簡介，不整筆重查）
  if (TOKEN) for (const f of list) {
    const rec = tmdb[f.id];
    if (!rec || rec.o || rec.oq || !rec.tm) continue;
    try { const io = await introAny(tmdbGet, rec.tm, ""); if (io.t && !io.l) rec.o = io.t; else if (io.t) { rec.fo = io.t; rec.fl = io.l; } rec.oq = 1; } catch (_) { /* 下次再問 */ }
    await new Promise((r) => setTimeout(r, 60));
  }
  // 這部片是哪一年推出的（y；TMDB 沒寫是 0）：影人新片通知用來分出老片重映（tools/notify.mjs）。舊紀錄沒有這一欄的補一次
  if (TOKEN) for (const f of list) {
    const rec = tmdb[f.id];
    if (!rec || !rec.tm || rec.y !== undefined) continue;
    try { rec.y = Number(String((await tmdbGet(`/movie/${rec.tm}`)).release_date || "").slice(0, 4)) || 0; } catch (_) { /* 下次再問 */ }
    await new Promise((r) => setTimeout(r, 60));
  }
  // 開眼電影頁的簡介（片商的中文文案）：TMDB 沒有中文簡介的片才讀。這一頁就是這部片自己的介紹頁（即將上映的片單從開眼來），不會配錯片。
  // 讀到的 30 天、沒有的 3 天再讀一次；一次最多 30 頁、每頁隔 1.2 秒
  const atIntro = prev.atIntro || {};
  let atRead = 0;
  for (const f of list) {
    const rec = tmdb[f.id], ai = atIntro[f.id];
    if (rec && rec.o) continue;
    if (ai && now - ai.at < (ai.t ? 30 : 3) * DAY) continue;
    if (atRead >= 30) break;
    atRead++;
    await new Promise((r) => setTimeout(r, 1200));
    try { atIntro[f.id] = { t: parseAtIntro(await page(`/movie/${f.id}/`)), at: now }; } catch (_) { /* 這次讀不到：下次再讀 */ }
  }
  for (const k of Object.keys(atIntro)) if (!byId.has(k) && !extra[k] && now - atIntro[k].at > 30 * DAY) delete atIntro[k];
  /** 簡介的順序：TMDB 繁中（港繁）→ 開眼的中文文案 → TMDB 英文（或原文，App 附翻譯）。is = 來源（App 寫「簡介來自…」） */
  const introOf = (id) => { const r = tmdb[id] || {}, a = atIntro[id]; return r.o ? { intro: r.o } : a && a.t ? { intro: a.t, is: "at" } : r.fo ? { intro: r.fo, il: r.fl } : {}; };
  for (const k of Object.keys(tmdb)) if (!byId.has(k) && !extra[k] && now - tmdb[k].at > 30 * DAY) delete tmdb[k];
  const films = list
    .map((f) => ({ title: f.title, release: f.release, rating: f.rating || "", runtime: f.runtime || 0, approx: !!f.approx, en: enOf(tmdb[f.id]), poster: tmdb[f.id] && tmdb[f.id].p ? "https://image.tmdb.org/t/p/w342" + tmdb[f.id].p : "", ...introOf(f.id), ...(tmdb[f.id] && tmdb[f.id].d ? { director: tmdb[f.id].d } : {}), ...(tmdb[f.id] && tmdb[f.id].c ? { cast: tmdb[f.id].c } : {}), ...(tmdb[f.id] && tmdb[f.id].pr ? { producer: tmdb[f.id].pr } : {}), ...(tmdb[f.id] && tmdb[f.id].w ? { writer: tmdb[f.id].w } : {}), ...(tmdb[f.id] && tmdb[f.id].i ? { pi: tmdb[f.id].i } : {}), ...(tmdb[f.id] && tmdb[f.id].tm ? { tm: tmdb[f.id].tm } : {}), url: `${AT}/movie/${f.id}/` }))
    .sort((a, b) => a.release.localeCompare(b.release) || a.title.localeCompare(b.title, "zh-Hant"));
  const recent = recentOf([...(prev.films || []), ...all], prev.recent, today);
  await done({ at: now, source: "開眼電影網", films, recent, tmdb, dates, atIntro, extra });
  console.log(`即將上映 ${films.length} 部（未來八週 ${weeks.length}、重點片 ${featured.length}），到 ${films.length ? films[films.length - 1].release : "-"}；有海報 ${films.filter((f) => f.poster).length}；驗證過編號 ${verified}、編號對不上 ${unverified}；這次問了 TMDB ${asked} 次、查了 ${looked} 部的電影頁；簡介：TMDB 中文 ${films.filter((f) => f.intro && !f.is && !f.il).length}、開眼 ${films.filter((f) => f.is === "at").length}（這次讀了 ${atRead} 頁）、外文 ${films.filter((f) => f.il).length}、沒有 ${films.filter((f) => !f.intro).length}；只知道哪一週的還有 ${films.filter((f) => f.approx).length} 部`);
  if (matchLog.length) console.log("不是靠開眼代號對到的：\n" + matchLog.join("\n"));
}
