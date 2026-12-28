// 台灣本土串流平台的上架資料（streams-tw.json）：Hami Video、friDay 影音、LiTV 各有哪些片、是訂閱還是單片付費。電影頁「哪裡可以線上看」跟 TMDB（JustWatch）的平台排在同一份清單。
// 用法：node tools/streams.mjs <上一份 streams-tw.json> <上一份 streams-at.json> <輸出檔> <進度的輸出檔>
//   環境變數 TMDB_TOKEN；DATA_BASE = data 分支的網址（讀歷年評分的電影編號）；FRI_REQ = 這一輪 friDay 最多讀幾頁（預設 40，還沒整份讀過時 80）；FRI_SECS = 最多讀幾秒（預設 120：這一步在每小時的場次更新裡，不可以拖太久）；HAMI_NOW=1 = 不等一天、馬上重讀
//  { updated, hami: { TMDB 編號: [片號, 方式] }, fri: { … }, litv: { … } }，方式的代號：s 訂閱、f 免費、r 租借（單次付費）、b 購買
//  只讀公開的頁面，一頁一頁讀、中間停一秒；只留「有沒有上架、怎麼付費、片號」，簡介、圖片、價格都不存。對方擋下來（403、429）這一輪就停，不重試、不繞過；對方要求停就停。
//  Hami：公開的網站地圖（10 個檔，帶片名、片長、單片價格），一天一次。價格 0 = 影劇館⁺（訂閱）、有價格 = 單次付費（跟它的分類頁核對過）。
//  friDay：電影分類頁照年份、地區一格一格讀（一頁 20 部），片名對得上的才開單片頁看年份、片長、適用方案。每輪只讀一點，第一次約兩天補齊。
//  LiTV：公開的網站地圖（電影接在戲劇後面，跨兩個檔，帶片名、片長、下架日），一天一次；片名對得上的才開單片頁看年份和付費方式（一輪最多 LITV_REQ 頁，預設 40）。
//  認片寧缺勿錯：片名鍵要完全相同，再比片長（Hami 沒有年份）或年份＋片長（friDay、LiTV）；對到兩部以上就放棄。黑白版不收（編號是原版的）。
//  超過三天讀不到的平台整個拿掉，不拿舊資料說「看得到」。進度另外放一個檔（App 不讀）。
import fs from "node:fs";
import { freshRun, report, tidy, today as dayNum, tmdbGet, WEEK } from "./tmdb-fresh.mjs";

const D = 864e5, un = (s) => String(s || "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, "&");
const MONO = /黑白版/;

/** Hami 網站地圖的一個檔 → [{ id, t, m 分鐘, how }] */
export function hamiItems(xml) {
  return String(xml).split("<url>").slice(1).map((b) => {
    const g = (re) => (b.match(re) || [])[1] || "", price = g(/<video:price[^>]*>(\d+)/);
    return { id: g(/\/product\/(\d+)\.do/), t: un(g(/<video:title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/video:title>/)).trim(), m: Math.round(Number(g(/<video:duration>(\d+)/)) / 60) || 0, how: price === "" ? "" : Number(price) > 0 ? "r" : "s" };
  }).filter((x) => x.id && x.t && x.how);
}
/** friDay 分類頁 → { list: [[片號, 片名]], last: 最後一頁是第幾頁 } */
export function friList(html) {
  const list = [...String(html).matchAll(/<a[^>]*href="\/movie\/detail\/(\d+)"[^>]*title="([^"]*)"/g)].map((m) => [m[1], un(m[2]).trim()]);
  return { list: [...new Map(list)], last: Math.max(1, ...[...String(html).matchAll(/[?&;]page=(\d+)/g)].map((m) => Number(m[1]))) };
}
const PLAN = { 影劇: "s", 單次付費: "r", 數位珍藏: "b", 免費: "f" };
/** friDay 單片頁 → { y 年份, m 分鐘, how, odd 沒看過的方案名稱 }；看不出是電影頁回 null */
export function friFilm(html) {
  const s = String(html), y = Number((s.match(/"copyrightYear"\s*:\s*"?(\d{4})/) || [])[1]) || 0, m = Number((s.match(/"duration"\s*:\s*"PT(\d+)M/) || [])[1]) || 0;
  const box = (s.match(/適用方案<\/p>\s*<ul[^>]*>([\s\S]*?)<\/ul>/) || [])[1];
  if (!y && !m) return null;
  const names = [...String(box || "").matchAll(/<li[^>]*>\s*([^<]+?)\s*<\/li>/g)].map((x) => x[1]);
  return { y, m, how: "sfrb".split("").filter((c) => names.some((n) => PLAN[n] === c)).join(""), odd: names.filter((n) => !PLAN[n]) };
}
/** LiTV 網站地圖的一個檔 → 裡面的電影 [{ id, t, m 分鐘, exp 下架日 }]。片名寫成「中文 English集」：只留中文那一段 */
export function litvItems(xml) {
  return String(xml).split("<url>").slice(1).map((b) => {
    const g = (re) => (b.match(re) || [])[1] || "", t = un(g(/<video:title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/video:title>/)).trim().replace(/集$/, "").trim();
    return { id: g(/\/movie\/watch\/(\w+)/), t: (t.match(/^(.*?[\u4e00-\u9fff][^\sA-Za-z]*(?:\s+[^\sA-Za-z]+)*)\s+[A-Za-z].*$/) || [])[1] || t, m: Math.round(Number(g(/<video:duration>(\d+)/)) / 60) || 0, exp: g(/<video:expiration_date>(\d{4}-\d\d-\d\d)/) };
  }).filter((x) => x.id && x.t);
}
/** LiTV 單片頁 → { y 年份, how, odd }；看不出是電影頁、還沒開賣（charge_mode 是空的）回 null，三天後再看。免費的片訂閱欄位也寫 SVOD，以免費的標記為準 */
export function litvFilm(html) {
  let p = null;
  try { p = JSON.parse((String(html).match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/) || [])[1]).props.pageProps.programInformation; } catch (_) { return null; }
  if (!p || !p.charge_mode) return null;
  const how = p.charge_mode === "F" ? "f" : { SVOD: "s", TVOD: "r" }[p.purchase_type] || "";
  return { y: Number(p.release_year) || 0, how, odd: how ? [] : [`${p.charge_mode}/${p.purchase_type}`] };
}
/** 是同一部嗎。f = 我們的片（y 原片年份、tw 台灣上映年、rt 片長），x = 平台的（y 沒有就是 0） */
export function same(f, x) {
  const near = f.rt && x.m ? Math.abs(f.rt - x.m) <= 5 : null;
  if (!x.y) return near === true; // 沒有年份：片長一定要對得上
  if (near === false) return false;
  return Math.abs(x.y - f.y) <= 1 || (near === true && x.y >= f.y - 1 && x.y <= f.tw + 1); // 平台有時寫台灣上映的年份：片長對得上才算
}
/** 平台的片 → { TMDB 編號: [片號, 方式] }。同一部片有兩筆（訂閱、單片各一筆，或字幕版、配音版）併起來；片號用第一筆 */
export function pair(items, byKey, keyOf) {
  const out = {};
  for (const x of items) {
    if (!x.how || MONO.test(x.t)) continue;
    const hit = [...new Map((byKey[keyOf(x.t)] || []).filter((f) => same(f, x)).map((f) => [f.tm, f])).keys()];
    if (hit.length !== 1) continue;
    const o = (out[hit[0]] ||= [/^\d+$/.test(x.id) ? Number(x.id) : x.id, ""]);
    o[1] = "sfrb".split("").filter((c) => o[1].includes(c) || x.how.includes(c)).join("");
  }
  return out;
}
/** 歷年評分 → 片名鍵 → [{ tm, y, tw }] */
export function filmsBy(ratings) {
  const by = {};
  for (const [k, v] of Object.entries(ratings || {})) {
    const i = k.lastIndexOf("|"), t = k.slice(0, i), tw = Number(k.slice(i + 1)) || 0;
    if (v && v.tm && !MONO.test(t)) (by[t] ||= []).push({ tm: v.tm, y: Number(v.y) || tw, tw });
  }
  return by;
}
const AREA = ["korea", "america", "thailand", "japan", "taiwan", "china", "hongkong", "france", "other"];
/** friDay 要讀的格子：[年份, 地區, 幾天讀一次]，今年、去年一天一次，更早的一週一次 */
export function friSlices(year) {
  const out = [];
  for (let y = year; y >= 2020; y--) for (const a of AREA) out.push([String(y), a, y >= year - 1 ? 1 : 7]);
  for (const a of AREA) out.push(["2010-2019", a, 7]);
  for (const y of ["2000-2009", "1990-1999", "1980-1989", "1970-1979"]) out.push([y, "all", 7]);
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { buildSync } = await import("esbuild");
  const [prevPath, prevAtPath, outPath, atPath] = process.argv.slice(2), now = Date.now(), nap = (ms) => new Promise((f) => setTimeout(f, ms));
  // 沒有這個檔（第一次）= null；有檔但讀不懂就停下來，不從零重建
  const read = (p) => (fs.existsSync(p) && fs.statSync(p).size ? JSON.parse(fs.readFileSync(p, "utf8")) : null);
  const prev = read(prevPath), st = read(prevAtPath) || {};
  const built = buildSync({ stdin: { contents: 'export { communityKey } from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, write: false, format: "esm", platform: "neutral", logLevel: "error", define: { APP_VERSION: '"tools"', IS_WEB: "false", RETIRED: "false" } });
  const { communityKey } = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
  const r0 = await fetch(`${process.env.DATA_BASE}/ratings-years.json?t=${now}`, { signal: AbortSignal.timeout(60000) });
  if (!r0.ok) throw new Error(`ratings-years.json：${r0.status}`);
  const byKey = filmsBy((await r0.json()).ratings);
  const fri = (st.fri ||= { cell: {}, t: {}, d: {}, at: 0 }), rt = (st.rt ||= {});
  const page = async (url) => { const r = await fetch(url, { headers: { "accept-language": "zh-TW" }, signal: AbortSignal.timeout(40000) }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.text(); };

  // ── Hami ──
  let hami = null;
  if (process.env.HAMI_NOW || now - (st.hami || 0) > 23 * 36e5) {
    try {
      const maps = [...(await page("https://hamivideo.hinet.net/sitemap/sitemap.xml")).matchAll(/<loc>\s*(https:\/\/hamivideo\.hinet\.net\/sitemap\/productAll_\d+\.xml)/g)].map((m) => m[1]).slice(0, 30);
      const all = [];
      for (const u of maps) { await nap(1000); all.push(...hamiItems(await page(u))); }
      if (all.length < 5000) throw new Error(`只讀到 ${all.length} 筆，不對勁`);
      hami = all;
    } catch (e) { console.log("Hami 這次沒讀到：" + e.message); }
  }
  // ── friDay：先讀到期的格子，再開單片頁 ──
  const cells = friSlices(new Date(now + 8 * 36e5).getUTCFullYear()), stop = Date.now() + (Number(process.env.FRI_SECS) || 120) * 1000;
  let left = Number(process.env.FRI_REQ) || (cells.some(([y, a]) => !fri.cell[y + "/" + a]) ? 80 : 40);
  const ask = async (p) => { left--; if (Date.now() > stop) throw new Error("時間到"); await nap(1000); return page("https://video.friday.tw" + p); };
  const due = cells.filter(([y, a, d]) => now - ((fri.cell[y + "/" + a] || {}).at || 0) > (d - 0.1) * D).sort((p, q) => ((fri.cell[p[0] + "/" + p[1]] || {}).at || 0) - ((fri.cell[q[0] + "/" + q[1]] || {}).at || 0));
  const looks = () => { // 片名對得上、還沒看過單片頁（或一個月沒看了）的
    const ids = new Set(Object.values(fri.cell).flatMap((c) => c.ids));
    return [...ids].filter((i) => byKey[communityKey(fri.t[i])] && now - (fri.d[i] ? fri.d[i][0] * D : 0) > 30 * D).sort((a, b) => (fri.d[a] ? 1 : 0) - (fri.d[b] ? 1 : 0) || b - a);
  };
  const odd = new Set();
  try {
    const half = Math.ceil(left / 2);
    for (const [y, a] of due) {
      if (left <= half && looks().length) break; // 一半留給單片頁
      if (left <= 0) break;
      const ids = [];
      for (let p = 1, last = 1; p <= Math.min(last, 25); p++) { const g = friList(await ask(`/movie/filter/all/${y}/all/${a}?page=${p}`)); last = g.last; for (const [i, t] of g.list) { ids.push(i); fri.t[i] = t; } if (!g.list.length) break; }
      const was = fri.cell[y + "/" + a];
      if (was && was.ids.length > 40 && ids.length * 2 < was.ids.length) throw new Error(`${y} ${a} 從 ${was.ids.length} 部變成 ${ids.length} 部，不對勁`);
      fri.cell[y + "/" + a] = { at: now, ids: [...new Set(ids)] }; fri.at = now;
    }
    for (const i of looks()) {
      if (left <= 0) break;
      const f = friFilm(await ask("/movie/detail/" + i));
      for (const n of (f && f.odd) || []) odd.add(n);
      fri.d[i] = [Math.floor(now / D), f ? f.y : 0, f ? f.m : 0, f ? f.how : ""]; fri.at = now;
    }
  } catch (e) { console.log("friDay 這一輪停在：" + e.message); }
  const onsale = new Set(Object.values(fri.cell).flatMap((c) => c.ids));
  for (const o of [fri.t, fri.d]) for (const i of Object.keys(o)) if (!onsale.has(i)) delete o[i]; // 下架的
  const friItems = Object.entries(fri.d).map(([id, [, y, m, how]]) => ({ id, t: fri.t[id], y, m, how }));

  // ── LiTV：一天讀一次片單，再開片名對得上的單片頁 ──
  const lit = (st.litv ||= { at: 0, items: {}, d: {} }), today = new Date(now + 8 * 36e5).toISOString().slice(0, 10);
  let litLeft = 0;
  try {
    if (now - lit.at > 23 * 36e5) {
      const maps = [...(await page("https://www.litv.tv/sitemap.xml")).matchAll(/<loc>\s*(https:\/\/www\.litv\.tv\/sitemap\d+\.xml)/g)].map((m) => m[1]).slice(0, 30), all = [];
      for (const u of maps) { await nap(1000); const l = litvItems(await page(u)); if (!l.length && all.length) break; all.push(...l); } // 電影是連在一起的一段，過了就不用再讀
      if (all.length < 1000 || (lit.n > 1000 && all.length * 2 < lit.n)) throw new Error(`只讀到 ${all.length} 部，不對勁`);
      lit.items = Object.fromEntries(all.filter((x) => byKey[communityKey(x.t)]).map((x) => [x.id, [x.t, x.m, x.exp]]));
      lit.n = all.length; lit.at = now;
      for (const i of Object.keys(lit.d)) if (!lit.items[i]) delete lit.d[i];
    }
    const todo = Object.keys(lit.items).filter((i) => now - (lit.d[i] ? lit.d[i][0] * D : 0) > (lit.d[i] && !lit.d[i][2] ? 3 : 30) * D).sort((a, b) => (lit.d[a] ? 1 : 0) - (lit.d[b] ? 1 : 0) || (a < b ? 1 : -1));
    litLeft = todo.length;
    for (const i of todo.slice(0, Number(process.env.LITV_REQ) || 40)) {
      await nap(1000);
      const f = litvFilm(await page("https://www.litv.tv/movie/watch/" + i).catch((e) => { if (e.message.startsWith("404 ")) return ""; throw e; }));
      for (const n of (f && f.odd) || []) odd.add("LiTV " + n);
      lit.d[i] = [Math.floor(now / D), f ? f.y : 0, f ? f.how : ""]; litLeft--;
    }
  } catch (e) { console.log("LiTV 這一輪停在：" + e.message); }
  const litItems = Object.entries(lit.d).filter(([i]) => lit.items[i] && !(lit.items[i][2] && lit.items[i][2] < today)).map(([id, [, y, how]]) => ({ id, t: lit.items[id][0], m: lit.items[id][1], y, how }));

  // ── 片長：只查片名對得上的，查過就記著 ──
  const token = process.env.TMDB_TOKEN || "", need = [...new Set([...(hami || []), ...friItems, ...litItems].flatMap((x) => (byKey[communityKey(x.t)] || []).map((f) => f.tm)))].filter((tm) => !(tm in rt));
  let n = 0, bad = 0;
  // 片長也是 TMDB 的資料，不可以存超過 6 個月：記下哪一天查的，舊的先、照編號重查（見 tools/tmdb-fresh.mjs）。沒有日期的是 2026-12-27 查的
  const day = dayNum(now), rtSt = (st.rtAt ||= {}), rtKeys = Object.keys(rt); rtSt.at ||= {};
  if (token) report("片長", rtSt, await freshRun(rtSt, rtKeys, (tm) => rtSt.at[tm] || 20814, day, { every: WEEK,
    one: async (tm) => { const d = await tmdbGet(token)(`/movie/${tm}`), m = Number((d || {}).runtime) || 0; if (!d) return "gone"; if (m) rt[tm] = m; return m ? "ok" : "blank"; },
    drop: (tm) => { delete rt[tm]; },
  }));
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (n < need.length && bad < 30) {
      const tm = need[n++], r = await fetch(`https://api.themoviedb.org/3/movie/${tm}`, { headers: { accept: "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, signal: AbortSignal.timeout(20000) }).catch(() => null);
      if (r && r.ok) { const m = Number((await r.json().catch(() => ({}))).runtime) || 0; if (m) { rt[tm] = m; rtSt.at[tm] = day; } } else if (!r || r.status !== 404) bad++;
    }
  }));
  if (hami && bad >= 30) { hami = null; console.log("TMDB 片長查不到，Hami 這次不換"); }
  for (const l of Object.values(byKey)) for (const f of l) f.rt = rt[f.tm] || 0;

  // ── 組出新的一份 ──
  const size = (o) => Object.keys(o || {}).length, out = { hami: (prev && prev.hami) || {}, fri: pair(friItems, byKey, communityKey), litv: pair(litItems, byKey, communityKey) };
  if (hami) {
    const h = pair(hami, byKey, communityKey), was = size(out.hami);
    if (was > 500 && size(h) * 2 < was) console.log(`Hami 從 ${was} 部變成 ${size(h)} 部，不對勁，沿用上一份`); else { out.hami = h; st.hami = now; }
  }
  if (now - (st.hami || 0) > 3 * D) out.hami = {};
  if (now - fri.at > 3 * D) out.fri = {};
  if (now - lit.at > 3 * D) out.litv = {};
  const body = { hami: out.hami, fri: out.fri, litv: out.litv }, keep = prev && JSON.stringify({ hami: prev.hami, fri: prev.fri, litv: prev.litv }) === JSON.stringify(body);
  fs.writeFileSync(outPath, JSON.stringify({ updated: keep ? prev.updated : now, ...body }) + "\n");
  st.rtAt = tidy(rtSt, Object.keys(rt));
  fs.writeFileSync(atPath, JSON.stringify(st) + "\n");
  const c = (o, h) => Object.values(o).filter((x) => x[1].includes(h)).length;
  console.log(`Hami ${hami ? hami.length + " 筆，" : "沿用，"}對到 ${size(out.hami)} 部（訂閱 ${c(out.hami, "s")}、單片 ${c(out.hami, "r")}）；friDay 片單 ${onsale.size} 部、開過 ${friItems.length}、對到 ${size(out.fri)} 部（訂閱 ${c(out.fri, "s")}、單片 ${c(out.fri, "r")}、購買 ${c(out.fri, "b")}、免費 ${c(out.fri, "f")}）；還有 ${due.filter(([y, a]) => ((fri.cell[y + "/" + a] || {}).at || 0) !== now).length} 格、${looks().length} 部單片頁留到下一輪；LiTV ${lit.n || 0} 部、片名對得上 ${size(lit.items)}、對到 ${size(out.litv)} 部（訂閱 ${c(out.litv, "s")}、單片 ${c(out.litv, "r")}、免費 ${c(out.litv, "f")}），${litLeft} 頁留到下一輪${odd.size ? "；沒看過的方案：" + [...odd].join("、") : ""}；${Math.round(fs.statSync(outPath).size / 1024)}KB${keep ? "，內容沒變" : ""}`);
}
